import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_169 AAT Incinerator", () => {
  it("damages up to 4 ground units; a damaged friendly spares your base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.aatIncinerator));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect([g.state.player1.groundArena[0].damage, g.state.player2.groundArena[0].damage]).toEqual([1, 1]);
    expect(g.state.player1.base.damage).toBe(0);
  });
  it("damages your base if no friendly unit was damaged", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.aatIncinerator));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.base.damage).toBe(2);
  });
});
