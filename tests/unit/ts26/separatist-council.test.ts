import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const DROID = Cards.units.token.battleDroid;
const XP = Cards.upgrades.token.experience;


const C = Cards.units.ts26.separatistCouncil;
const choose = (g: G, id: string) => g.chooseOptionAsync(1, id);
// TS26_49 Separatist Council: "When Played/On Attack: Choose one: Create a Battle Droid token. Give 2 Experience tokens to a Battle Droid token."
describe("TS26_49 Separatist Council", () => {
  it("When Played: create a Battle Droid", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    await choose(g, "droid");
    expect(units(g).filter(u => u.cardId === DROID)).toHaveLength(1);
  });

  it("When Played: 2 Experience tokens on a Battle Droid", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, DROID));
    await play(g);
    await choose(g, "xp");
    await F.pick(g, 1, units(g).find(u => u.cardId === DROID)!.playId);
    expect(F.upgradeIds(units(g).find(u => u.cardId === DROID)!)).toEqual([XP, XP]);
  });

  it("On Attack: the same choice, then the attack continues", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await choose(g, "droid");
    expect(units(g).filter(u => u.cardId === DROID)).toHaveLength(1);
    expect(me(g, 2).base.damage).toBe(2);
  });
});
