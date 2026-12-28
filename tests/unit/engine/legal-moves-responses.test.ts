import { describe, expect, it } from "vitest";
import type { NextApiRequest, NextApiResponse } from "next";
import { legalMoves } from "@/server/engine/legal-moves";
import newGame from "../../../pages/api/engine/new-game";
import publicDispatch from "../../../pages/api/engine/dispatch";
import undo from "../../../pages/api/puzzle/undo";
import { setContext } from "@/server/engine/game-store";
import type { DispatchResponse, LegalMove } from "@/lib/engine/message-types";
import { board, load } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

const MARINE = Cards.units.sor.battlefieldMarine;
const vanquishBoard = () => board()
  .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
  .WithGroundUnitForPlayer(2, MARINE);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function call<T>(handler: (req: NextApiRequest, res: NextApiResponse<any>) => unknown, body: unknown): Promise<{ status: number; body: T }> {
  const out = { status: 0, body: undefined as T };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(value: T) { out.body = value; return res; },
    setHeader() { return res; },
    end() { return res; },
  } as unknown as NextApiResponse;
  await handler({ method: "POST", query: {}, headers: {}, body } as unknown as NextApiRequest, res);
  return out;
}

describe("responses carry legal moves", () => {
  it("lists the next player's moves after a finished action", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE));
    await g.dispatchAsync(1, "pass-action", {});
    expect(g.lastDispatchResponse?.legalMoves).toEqual(legalMoves(g.state, 2));
    expect(g.lastDispatchResponse?.legalMoves?.map(m => m.dispatchType)).toContain("initiate-attack");
  });

  it("lists none while a prompt is open, and all of them after a refusal with no prompt", async () => {
    const g = load(vanquishBoard());
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.legalMoves).toBeUndefined();

    const fresh = load(board());
    await fresh.dispatchAsync(2, "pass-action", {});
    expect(fresh.lastDispatchResponse?.invalidAction).toBe(true);
    expect(fresh.lastDispatchResponse?.legalMoves).toEqual(legalMoves(fresh.state, 1));
  });

  it("drives a game through the public endpoint with the moves as sent", async () => {
    const created = await call<{ gameId: string; legalMoves: LegalMove[] }>(newGame, { withGameState: vanquishBoard().Build() });
    const play = created.body.legalMoves.find(m => m.dispatchType === "play-card")!;
    const { gameId } = created.body;

    const played = await call<{ response: DispatchResponse }>(publicDispatch, { message: { gameId, dispatch: play }, context: null });
    expect(played.status).toBe(200);
    const request = played.body.response.resolutionNeeded as { fromPlayIds: string[]; player: 1 | 2 };
    const answer = { dispatchType: "choose-target", dispatchData: { targetPlayIds: [request.fromPlayIds[0]] }, player: request.player };

    const answered = await call<{ response: DispatchResponse }>(publicDispatch, { message: { gameId, dispatch: answer }, context: null });
    expect(answered.body.response.invalidAction).toBeFalsy();
    expect(answered.body.response.newGameState?.player2.groundArena).toHaveLength(0);
  });

  it("still takes the named shortcuts", async () => {
    const created = await call<{ gameId: string }>(newGame, { withGameState: board().Build() });
    const passed = await call<{ response: DispatchResponse }>(publicDispatch, {
      message: { gameId: created.body.gameId, dispatch: { type: "passAction", playerId: 1 } }, context: null,
    });
    expect(passed.body.response.invalidAction).toBeFalsy();
  });

  it("gives the moves back after an undo", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE));
    const before = structuredClone(g.state);
    await g.dispatchAsync(1, "claim-initiative", {});
    setContext("undo-test", { game: { id: "undo-test", currentGameState: g.state, gameStateHistory: [before], gameLog: [] }, pending: null });
    const undone = await call<{ legalMoves: LegalMove[] }>(undo, { gameId: "undo-test" });
    expect(undone.body.legalMoves.map(m => m.dispatchType)).toEqual(["use-ability", "initiate-attack", "claim-initiative", "pass-action"]);
  });
});
