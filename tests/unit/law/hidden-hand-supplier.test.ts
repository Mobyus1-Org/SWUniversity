import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, upgradeIds, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const XP = Cards.upgrades.token.experience;

describe("LAW_257 Hidden Hand Supplier", () => {
  it("may pay 1 to give another unit Experience", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.law.hiddenHandSupplier));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
  it("may decline, paying nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "LAW_257"));
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(before);
  });
});
