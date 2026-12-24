import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power, pick, prompt } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("LOF_217 Force Slow", () => {
  it("gives an exhausted unit -8/-0, offering only exhausted units", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG, false).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.forceSlow));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect([power(g.state.player2.groundArena[0]), hp(g.state.player2.groundArena[0])]).toEqual([0, 7]);
  });
});
