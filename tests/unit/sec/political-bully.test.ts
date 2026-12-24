import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_241 Political Bully", () => {
  it("may deal 2 to a ground unit with another Official", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.belovedOrator).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.politicalBully));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });
  it("offers nothing without one", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.politicalBully));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SEC_097").WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "SEC_241"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual(g.state.player2.groundArena.map(() => 0));
  });
});
