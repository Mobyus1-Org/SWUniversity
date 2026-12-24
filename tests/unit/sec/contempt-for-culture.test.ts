import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, ids } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_246 Contempt for Culture", () => {
  it("deals 2 to a non-Vehicle unit and creates a Spy", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithSpaceUnitForPlayer(2, Cards.units.sor.allianceXWing).WithCardInHandForPlayer(1, Cards.events.sec.contemptForCulture));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(ids(g.state.player1.groundArena)).toEqual(["SEC_T01"]);
  });
});
