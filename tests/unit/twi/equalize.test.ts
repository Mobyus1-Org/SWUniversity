import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("TWI_055 Equalize", () => {
  it("shrinks a second unit if you control fewer than its controller", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.equalize));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[1].playId]);
    await pick(g, 1, g.state.player2.groundArena[1].playId);
    expect(g.state.player2.groundArena.map(u => [power(u), hp(u)])).toEqual([[1, 5], [1, 5]]);
  });
  it("stops at one otherwise", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.equalize));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(prompt(g)).toBeFalsy();
  });
});
