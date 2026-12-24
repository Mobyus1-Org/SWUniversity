import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_111 Maz Kanata", () => {
  it("may attack with a Force unit at +2/+0", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.lof.mazKanata));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(6);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_146").WithCardInHandForPlayer(1, "LOF_111"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena.slice(0, 1).every(u => u.ready)).toBe(true);
    expect(g.state.player2.base.damage).toBe(0);
  });
});
