import { describe, expect, it } from "vitest";
import { randomUUID } from "crypto";
import { processPuzzleDispatch } from "@/server/puzzle/puzzle-dispatch";
import { hydrateGame } from "@/server/engine/dispatch-listener";
import type { DispatchData, DispatchType } from "@/lib/engine/message-types";
import type { EngineContext } from "@/server/engine/pending-resolution";
import type { Game } from "@/lib/engine/game";
import { board } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

// With Player 2's initiative unclaimed, Player 2 gets turns. The puzzle CPU takes them.

const MARINE = Cards.units.sor.battlefieldMarine;

function context(): EngineContext {
  const gs = board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build();
  const game: Game = { id: "t", currentGameState: gs, gameStateHistory: [], gameLog: [] };
  hydrateGame(game);
  return { game, pending: null };
}

const send = (ctx: EngineContext, dispatchType: DispatchType, dispatchData: DispatchData = {}) =>
  processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType, dispatchData, fromPlayer: 1 }, ctx);

describe("the puzzle CPU's turn", () => {
  it("passes, handing the turn back", () => {
    const start = context();
    const attacker = start.game.currentGameState.player1.groundArena[0].playId;
    const chosen = send(start, "initiate-attack", { playId: attacker });
    const done = send(chosen.context, "choose-target", { targetZones: ["Base"], targetPlayers: [2] });

    const gs = done.context.game.currentGameState;
    expect(gs.activePlayer).toBe(1);
    expect(gs.gamePhase).toBe("ActionPhase");
    expect(done.response.legalMoves?.map(m => m.dispatchType)).toContain("initiate-attack");
    expect(done.context.game.gameLog.join("\n")).toContain("Player 2 passed");
  });

  it("adds no undo step of its own", () => {
    const start = context();
    const attacker = start.game.currentGameState.player1.groundArena[0].playId;
    const chosen = send(start, "initiate-attack", { playId: attacker });
    const done = send(chosen.context, "choose-target", { targetZones: ["Base"], targetPlayers: [2] });

    expect(done.context.game.gameStateHistory).toHaveLength(1);
    expect(done.context.game.gameStateHistory[0].activePlayer).toBe(1);
  });

  it("ends the phase when both pass", () => {
    const done = send(context(), "pass-action");
    expect(done.context.game.currentGameState.gamePhase).not.toBe("ActionPhase");
  });

  it("does not move when Player 1's dispatch is refused", () => {
    const refused = send(context(), "initiate-attack", { playId: "nope" });
    expect(refused.response.invalidAction).toBe(true);
    expect(refused.context.game.currentGameState.activePlayer).toBe(1);
  });
});
