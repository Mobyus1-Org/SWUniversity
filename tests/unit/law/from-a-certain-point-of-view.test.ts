import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";


describe("LAW_264 From a Certain Point of View", () => {
  it("plays a card ignoring its aspect penalties", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.law.fromACertainPointOfView).WithCardInHandForPlayer(1, 'SOR_164'));
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await g.chooseCardFromHandAsync(1, 0);
    expect(before - g.state.player1.resources.filter(r => r.ready).length).toBe(4); // Wampa's printed cost, no Aggression penalty
    expect(ids(g.state.player1.groundArena)).toEqual(["SOR_164"]);
  });
});
