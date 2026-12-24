import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LAW_207 Attack From All Sides", () => {
  it("deals 3 damage with fewer than 4 aspects", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.law.attackFromAllSides));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
  it("may deal 5 with 4 or more friendly aspects", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(1, Cards.units.law.interrogationDroid).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.law.attackFromAllSides));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    expect(g.state.player2.groundArena[0].damage).toBe(5);
  });
  it("may keep it at 3", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(1, Cards.units.law.interrogationDroid).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.law.attackFromAllSides));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await no(g, 1);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
});
