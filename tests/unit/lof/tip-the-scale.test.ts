import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_226 Tip the Scale", () => {
  it("discards a non-unit card from the opponent's hand", async () => {
    const g = load(board().WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(2, Cards.events.lof.rampage).WithCardInHandForPlayer(1, Cards.events.lof.tipTheScale));
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "choose-target", { targetIndices: [0] });
    expect(ids(g.state.player2.hand)).toHaveLength(2); // a unit is not a legal choice
    await g.dispatchAsync(1, "choose-target", { targetIndices: [1] });
    expect(ids(g.state.player2.hand)).toEqual([MARINE]);
  });
});
