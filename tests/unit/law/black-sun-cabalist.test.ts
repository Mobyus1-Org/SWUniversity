import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const XP = Cards.upgrades.token.experience;

describe("LAW_249 Black Sun Cabalist", () => {
  it("gives Experience to another Underworld unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.weequayPirate).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.law.blackSunCabalist));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
});
