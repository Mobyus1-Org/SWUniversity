import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_162 Crosshair", () => {
  it("may damage a friendly unit to hit the defending base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.crosshair).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(1); // Crosshair himself died in combat
    expect(g.state.player2.base.damage).toBe(2);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SEC_162").WithGroundUnitForPlayer(1, "SOR_046"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual(g.state.player1.groundArena.map(() => 0));
    expect(g.state.player2.base.damage).toBe(2);
  });
});
