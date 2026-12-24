import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, chooseNothing } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_099 Paladin Training Corvette", () => {
  it("may give Experience to up to 3 Force units", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.ezraBridger).WithGroundUnitForPlayer(1, Cards.units.lof.ezraBridger).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.lof.paladinTrainingCorvette));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toHaveLength(2);
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena.map(u => u.upgrades.length)).toEqual([1, 1, 0]);
  });
  it("may choose no units", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_046").WithCardInHandForPlayer(1, "LOF_099"));
    await g.playCardFromHandAsync(1, 0);
    await chooseNothing(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
  });
});
