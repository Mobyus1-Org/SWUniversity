import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";


describe("TWI_125 The Clone Wars", () => {
  it("pays X for X Clones, and the opponent gets X Droids", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.theCloneWars));
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await g.chooseOptionAsync(1, "2");
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(before - 2);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T02", "TWI_T02"]);
    expect(ids(g.state.player2.groundArena)).toEqual(["TWI_T01", "TWI_T01"]);
  });
});
