import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("LOF_127 Rampage", () => {
  it("gives each friendly Creature +2/+2 and nothing else", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sor.wampa).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, Cards.units.sor.wampa).WithCardInHandForPlayer(1, Cards.events.lof.rampage));
    await g.playCardFromHandAsync(1, 0);
    const [w1, m] = g.state.player1.groundArena;
    expect([power(w1), hp(w1)]).toEqual([6, 7]);
    expect(power(m)).toBe(3);
    expect(power(g.state.player2.groundArena[0])).toBe(4);
  });
});
