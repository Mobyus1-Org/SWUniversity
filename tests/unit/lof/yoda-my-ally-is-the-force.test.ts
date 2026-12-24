import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, setForce, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LOF_101 Yoda", () => {
  it("may use the Force to heal 5, then damage a unit for twice your units", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.lof.yoda));
    setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseBaseAsync(1, 1);
    expect(g.state.player1.base.damage).toBe(5);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(4);
  });
  it("may keep the Force", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "LOF_101"));
    setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual(g.state.player2.groundArena.map(() => 0));
  });
});
