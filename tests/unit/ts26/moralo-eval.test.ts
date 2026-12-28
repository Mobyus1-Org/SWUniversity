import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const SHIELD = Cards.upgrades.token.shield;


const C = Cards.units.ts26.moraloEval;
// TS26_73 Moralo Eval: "Shielded. When your base is dealt combat damage: You may deal 1 damage to a unit."
describe("TS26_73 Moralo Eval", () => {
  it("has Shielded", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(F.upgradeIds(units(g)[0])).toContain(SHIELD);
  });

  it("when your base takes combat damage, may deal 1 damage to a unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.yes(g, 2);
    await F.pick(g, 2, units(g)[0].playId);
    expect(units(g)[0].damage).toBe(1);
  });

  it("may be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.decline(g, 2);
    expect(units(g)[0].damage).toBe(0);
  });

  it("non-combat base damage does not trigger it", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, Cards.units.ts26.r2d2Raid).WithGroundUnitForPlayer(2, C));
    await play(g);
    await F.yes(g, 1);
    await F.pick(g, 1, "player2.base");
    expect(F.prompt(g)).toBeFalsy();
  });
});
