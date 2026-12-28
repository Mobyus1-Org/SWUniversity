import { describe, expect, it } from "vitest";
import { board, load, pick, prompt } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

const vanquishBoard = () => load(board()
  .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
  .WithGroundUnitForPlayer(2, Cards.units.sor.battlefieldMarine));

describe("prompt enforcement", () => {
  it("refuses an answer from the other player", async () => {
    const g = vanquishBoard();
    await g.playCardFromHandAsync(1, 0);
    const marine = g.state.player2.groundArena[0].playId;
    await pick(g, 2, marine);
    expect(g.lastDispatchResponse?.invalidReason).toBe("It's not your decision.");
    expect(g.state.player2.groundArena).toHaveLength(1);
    await pick(g, 1, marine);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("refuses a pass while a choice is open, and keeps the choice", async () => {
    const g = vanquishBoard();
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.lastDispatchResponse?.invalidReason).toBe("Answer the open prompt first.");
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("restates the prompt when an answer is refused", async () => {
    const g = vanquishBoard();
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, "nope");
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(prompt(g)?.type).toBe("Target");
  });

  it("restates the prompt when the other player answers", async () => {
    const g = vanquishBoard();
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.type).toBe("Target");
  });

  it("refuses the same move sent twice", async () => {
    const g = vanquishBoard();
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "play-card", { cardId: Cards.events.sor.vanquish, fromZone: "Hand" });
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(prompt(g)?.type).toBe("Target");
  });

  it("forgets the old prompt when a new state is loaded", async () => {
    const g = vanquishBoard();
    await g.playCardFromHandAsync(1, 0);
    g.loadNewState(board().WithActivePlayer(1).Build());
    await g.dispatchAsync(1, "pass-action", {});
    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
  });
});
