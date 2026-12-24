import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_212 Freelance Assassin", () => {
  it("may pay 2 to deal 2", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.twi.freelanceAssassin));
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(before - 2);
  });
  it("may skip", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.twi.freelanceAssassin));
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});
