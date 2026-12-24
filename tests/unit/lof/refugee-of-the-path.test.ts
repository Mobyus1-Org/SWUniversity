import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, upgradeIds, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_242 Refugee of The Path", () => {
  it("may give a Shield to a unit with Sentinel only", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sor.cellBlockGuard).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.lof.refugeeOfThePath));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.token.shield]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_063").WithCardInHandForPlayer(1, "LOF_242"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
  });
});
