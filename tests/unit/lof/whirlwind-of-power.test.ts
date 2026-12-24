import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power, pick } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("LOF_078 Whirlwind of Power", () => {
  it("gives -2/-2 without a Force unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.lof.whirlwindOfPower));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    const u = g.state.player2.groundArena[0];
    expect([power(u), hp(u)]).toEqual([1, 5]);
  });
  it("gives -3/-3 if you control a Force unit, defeating a 3-HP unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi).WithCardInHandForPlayer(1, Cards.events.lof.whirlwindOfPower));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
