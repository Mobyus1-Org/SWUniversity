import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, power, pick, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_165 Asajj Ventress", () => {
  it("gives another friendly Force unit +2/+0 when played", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.lof.asajjVentress));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(power(g.state.player1.groundArena[0])).toBe(6);
  });
  it("does the same on attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.asajjVentress).WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(power(g.state.player1.groundArena[1])).toBe(6);
    expect(g.state.player2.base.damage).toBe(5);
  });
});
