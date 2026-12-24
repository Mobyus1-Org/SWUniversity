import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, ids, no, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_170 Bendu", () => {
  it("deals 3 damage to each other unit on attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.bendu).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual([0, 3]);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
    expect(g.state.player2.base.damage).toBe(10);
  });
  it("offers the When Defeated of a unit his On Attack kills, then finishes the attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.bendu).WithGroundUnitForPlayer(2, Cards.units.lof.lothCat));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(prompt(g)?.helperText).toMatch(/Exhaust a ground unit/);
    await no(g, 2);
    expect(g.state.player2.base.damage).toBe(10);
  });
});
