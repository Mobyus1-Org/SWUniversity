import type { NextApiRequest, NextApiResponse } from "next";

import { methodNotAllowed } from "@/server/auth/http";
import { requireAuthApi } from "@/server/auth/guards";
import { getSessionFromRequest } from "@/server/auth/session";
import { puzzleViewer } from "@/server/auth/puzzle-access";
import { canCreate, canDelete, canEdit, canView } from "@/server/puzzle/puzzle-permissions";
import { isAtPuzzleCap } from "@/server/puzzle/puzzle-cap";
import { PUZZLE_CAP_MESSAGE } from "@/util/puzzle-cap";
import { hydratePuzzleGame } from "@/server/puzzle/adapters/puzzle-runtime";
import { MongoDBPuzzleRepository } from "@/server/puzzle/adapters/mongodb-puzzle-repository";
import { devFixturePuzzles } from "@/server/puzzle/dev-fixtures";
import { SetGame } from "@/server/engine/core-functions";
import { hydrateGame, computeSentinelPlayIds, computeSilencedPlayIds, computeUnitBuffs } from "@/server/engine/dispatch-listener";
import type { PuzzleData } from "@/server/puzzle/puzzle-repository";
import { asWinCondition, winConditionSetupError } from "@/util/puzzle-win-condition";
import type { MirrorMatch } from "@/util/puzzle-win-condition";
import { legalMoves } from "@/server/engine/legal-moves";
import type { LegalMove } from "@/lib/engine/message-types";
import { mirrorMatchForResponse, mirrorSetupError } from "@/server/puzzle/mirror-match";
import type { GameState, Game } from "@/lib/engine/game";

const repo = new MongoDBPuzzleRepository();

/** `atPuzzleCap` says only whether the viewer may create more — the limit itself is never sent. */
type ListResponse = { puzzles: PuzzleData[]; atPuzzleCap?: boolean };
type LoadResponse = { gameState: GameState; sentinelPlayIds: string[]; silencedPlayIds: string[]; unitBuffs: Record<string, { power: number; hp: number }>; mirror: MirrorMatch | null; legalMoves: LegalMove[] };
type ErrorResponse = { error: string };
type ResponseBody = ListResponse | LoadResponse | PuzzleData | ErrorResponse | { id: string };

export default async function handler(
  request: NextApiRequest,
  response: NextApiResponse<ResponseBody>,
) {
  // GET — list puzzles, or load a specific puzzle by ?id=X (public)
  if (request.method === "GET") {
    const id = request.query.id;
    if (id !== undefined) {
      try {
        // Visibility applies to load-by-id too. Refused and missing both read as 404 so a puzzle's
        // existence is not leaked to someone who may not see it.
        const viewer = await puzzleViewer(await getSessionFromRequest(request));
        const subject = await repo.find(String(id));
        if (!subject || !canView(viewer, subject)) {
          return response.status(404).json({ error: `Puzzle "${String(id)}" not found.` });
        }
        const raw = await repo.load(String(id));
        const gameState = hydratePuzzleGame(raw);
        const tempGame: Game = { id: "", currentGameState: structuredClone(gameState), gameStateHistory: [], gameLog: [] };
        hydrateGame(tempGame);
        SetGame(tempGame);
        const sentinelPlayIds = computeSentinelPlayIds(tempGame.currentGameState);
        const silencedPlayIds = computeSilencedPlayIds(tempGame.currentGameState);
        const unitBuffs = computeUnitBuffs(tempGame.currentGameState);
        SetGame(null);
        const moves = legalMoves(tempGame.currentGameState, tempGame.currentGameState.activePlayer);
        return response.status(200).json({ gameState, sentinelPlayIds, silencedPlayIds, unitBuffs, mirror: mirrorMatchForResponse(gameState), legalMoves: moves });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Not found.";
        return response.status(404).json({ error: msg });
      }
    }

    try {
      const session = await getSessionFromRequest(request);
      const viewer = await puzzleViewer(session);
      // In dev, append synthetic fixtures (one per status + the two legacy deploy derivations),
      // filtered by the same visibility rules as real puzzles. No-op in production.
      const puzzles = [...(await repo.list(viewer)), ...devFixturePuzzles(viewer)];
      // The intended solution is gated to registered users. Anonymous clients never
      // receive it over the wire (the client-side button gate is only UX). hints stay.
      const gated = session
        ? puzzles
        : puzzles.map((p) => ({ ...p, intendedSolution: [] }));
      // Owner ids are only for the owner (to recognise their own puzzles) and Admins; everyone else
      // has no use for them.
      const exposed = gated.map((p) => (viewer.level === "admin" || (viewer.userId && p.createdBy === viewer.userId)
        ? p
        : { ...p, createdBy: undefined }));
      const atPuzzleCap = session && viewer.level !== "admin" ? await isAtPuzzleCap(session.user.id) : false;
      return response.status(200).json({ puzzles: exposed, atPuzzleCap });
    } catch {
      return response.status(200).json({ puzzles: [] });
    }
  }

  // POST — save a puzzle (any signed-in user; non-admins only their own editable puzzles)
  if (request.method === "POST") {
    const session = await requireAuthApi(request, response);
    if (!session) return;
    const viewer = await puzzleViewer(session);
    if (!canCreate(viewer)) return response.status(403).json({ error: "Forbidden" });

    try {
      const puzzle = request.body as PuzzleData;
      if (!puzzle || typeof puzzle !== "object" || !puzzle.initialGamestate) {
        return response.status(400).json({ error: "Missing or invalid puzzle in request body." });
      }
      // Edits: the puzzle must exist, be visible to the caller and be theirs to edit right now.
      // Creates: always land as `hidden`, owned by the caller — the client never picks either.
      if (puzzle.id) {
        const existing = await repo.find(String(puzzle.id));
        if (!existing || !canView(viewer, existing)) return response.status(404).json({ error: "Puzzle not found." });
        if (!canEdit(viewer, existing)) return response.status(403).json({ error: "You can't edit this puzzle in its current status." });
      }
      // New puzzles count against the owner's limit; edits to existing ones never do. Admins are exempt.
      if (!puzzle.id && viewer.level !== "admin" && await isAtPuzzleCap(session.user.id)) {
        return response.status(403).json({ error: PUZZLE_CAP_MESSAGE });
      }
      const startState = hydratePuzzleGame(puzzle.initialGamestate);
      const winCondition = asWinCondition(puzzle.winCondition);
      const setupError = winConditionSetupError(startState, winCondition)
        ?? (winCondition === "mirror" ? mirrorSetupError(startState) : null);
      if (setupError) return response.status(400).json({ error: setupError });
      // The image is Admin-curated: for everyone else an edit leaves the stored image untouched and a
      // new puzzle takes the default (the repository treats an absent assetPath that way).
      const toSave = viewer.level === "admin" ? puzzle : { ...puzzle, assetPath: undefined };
      // A member's new puzzle starts as a private draft (`user-hidden`); an Admin's goes on the Admin shelf.
      const saved = await repo.save(toSave, session.user.id, viewer.level === "admin" ? "hidden" : "user-hidden");
      return response.status(200).json(saved);
    } catch (error) {
      console.error("puzzle save error", error);
      return response.status(500).json({ error: "Failed to save puzzle." });
    }
  }

  // DELETE — permanently remove a puzzle (?id=): admins any, owners their own in-progress ones
  if (request.method === "DELETE") {
    const session = await requireAuthApi(request, response);
    if (!session) return;
    const viewer = await puzzleViewer(session);
    if (!canCreate(viewer)) return response.status(403).json({ error: "Forbidden" });

    const id = request.query.id;
    if (typeof id !== "string" || !id) return response.status(400).json({ error: "Missing puzzle id." });

    try {
      const existing = await repo.find(id);
      if (!existing || !canView(viewer, existing)) return response.status(404).json({ error: "Puzzle not found." });
      if (!canDelete(viewer, existing)) return response.status(403).json({ error: "You can't delete this puzzle in its current status." });
      await repo.delete(id);
      return response.status(200).json({ id });
    } catch (error) {
      console.error("puzzle delete error", error);
      return response.status(500).json({ error: "Failed to delete puzzle." });
    }
  }

  return methodNotAllowed(response, "GET, POST, DELETE");
}
