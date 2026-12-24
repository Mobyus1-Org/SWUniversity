import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, ids, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_088 Anakin Skywalker", () => {
  it("may return the only attacker to hand and heal 2", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithGroundUnitForPlayer(1, 'LAW_088').WithGroundUnitForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    await yes(g, 1);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(g.state.player1.base.damage).toBe(3);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LAW_088").WithGroundUnitForPlayer(1, "SOR_095"));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    await decline(g);
    expect(g.state.player1.groundArena).toHaveLength(2);
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
