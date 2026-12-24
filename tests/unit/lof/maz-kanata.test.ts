import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt } from "../priority-fixtures";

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
});
