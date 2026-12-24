import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, power, pick, yes, prompt, decline } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("LOF_106 Acclamator Assault Ship", () => {
  it("may give another unit +5/+5 on attack", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.acclamatorAssaultShip).WithGroundUnitForPlayer(1, MARINE));
    const ship = g.state.player1.spaceArena[0].playId;
    await attack(g, 1, ship, "base");
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).not.toContain(ship);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect([power(g.state.player1.groundArena[0]), hp(g.state.player1.groundArena[0])]).toEqual([8, 8]);
    expect(g.state.player2.base.damage).toBe(5);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, "LOF_106").WithGroundUnitForPlayer(1, "SOR_095"));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await decline(g);
    expect(power(g.state.player1.groundArena[0])).toBe(3);
    expect(g.state.player2.base.damage).toBe(5);
  });
});
