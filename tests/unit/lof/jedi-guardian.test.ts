import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LOF_049 Jedi Guardian", () => {
  it("gets +2/+0 while defending", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, Cards.units.lof.jediGuardian));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(6);
  });
  it("gets nothing while attacking", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.jediGuardian));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(4);
  });
});
