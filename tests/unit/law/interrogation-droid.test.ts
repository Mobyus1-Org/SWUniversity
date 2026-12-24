import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LAW_075 Interrogation Droid", () => {
  it("exhausts an enemy unit; a cheap one's controller discards", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.units.law.interrogationDroid).WithCardInHandForPlayer(2, BIG));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    await g.chooseCardFromHandAsync(2, 0);
    expect(g.state.player2.hand).toHaveLength(0);
  });
  it("no discard for a unit costing more than 3", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.law.interrogationDroid).WithCardInHandForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(prompt(g)).toBeFalsy();
  });
  it("no discard if the unit was already exhausted", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE, false).WithCardInHandForPlayer(1, Cards.units.law.interrogationDroid).WithCardInHandForPlayer(2, BIG));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(prompt(g)).toBeFalsy();
    expect(g.state.player2.hand).toHaveLength(1);
  });
});
