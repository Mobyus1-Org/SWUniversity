import type { NextApiRequest, NextApiResponse } from "next";

import { methodNotAllowed } from "@/server/auth/http";
import { requireAuthApi } from "@/server/auth/guards";
import { puzzleViewer } from "@/server/auth/puzzle-access";
import { MongoDBPuzzleRepository } from "@/server/puzzle/adapters/mongodb-puzzle-repository";
import { canMoveStatus, canView, normalizeReviewNote } from "@/server/puzzle/puzzle-permissions";
import { parsePuzzleStatus } from "@/server/puzzle/puzzle-status";

const repo = new MongoDBPuzzleRepository();

/**
 * Move a puzzle along the review pipeline. Admins may set any status (optionally with a reviewer
 * note when sending a puzzle to Needs Work); owners may only submit/withdraw their own puzzle.
 * The rules live in puzzle-permissions.ts.
 */
export default async function handler(request: NextApiRequest, response: NextApiResponse) {
  if (request.method !== "POST") return methodNotAllowed(response, "POST");

  const session = await requireAuthApi(request, response);
  if (!session) return;

  try {
    const body = request.body as { id?: unknown; status?: unknown; reviewNote?: unknown };
    const status = parsePuzzleStatus(body.status);
    if (typeof body.id !== "string" || !body.id || !status) {
      return response.status(400).json({ error: "id and a valid status are required" });
    }

    const viewer = await puzzleViewer(session);
    const existing = await repo.find(body.id);
    if (!existing || !canView(viewer, existing)) return response.status(404).json({ error: "Not found" });
    if (!canMoveStatus(viewer, existing, status)) {
      return response.status(403).json({ error: "You can't move this puzzle to that status." });
    }

    // Only an Admin's Needs Work carries feedback; the repository clears it for every other status.
    const reviewNote = viewer.level === "admin" && status === "needs-work" ? normalizeReviewNote(body.reviewNote) : "";
    const doc = await repo.setStatus(body.id, status, reviewNote);
    if (!doc) return response.status(404).json({ error: "Not found" });

    return response.status(200).json({
      id: doc.id,
      name: doc.name,
      status: doc.status,
      reviewNote: doc.reviewNote ?? "",
    });
  } catch (err) {
    console.error("status update error", err);
    return response.status(500).json({ error: "Failed to update puzzle status." });
  }
}
