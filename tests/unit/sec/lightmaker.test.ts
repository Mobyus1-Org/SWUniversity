import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_207 Lightmaker", () => {
  it("exhausts each enemy unit in the chosen arena when defeated", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.lightmaker, true, 3).WithSpaceUnitForPlayer(2, Cards.units.sec.fulminatrix).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await g.chooseOptionAsync(1, "Ground");
    expect(g.state.player2.groundArena.map(u => u.ready)).toEqual([false, false]);
  });
  it("has Raid 4", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.lightmaker));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(7);
  });
});
