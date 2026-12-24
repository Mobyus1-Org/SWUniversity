import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.upgrades.ash.warriorsLegacy;

describe("ASH_134 Warrior's Legacy", () => {
  it("the attached unit gains When Defeated: create a Mandalorian token", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, BIG));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    await g.dispatchAsync(2, "pass-action", {});
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(units(g).map(u => u.cardId)).toEqual([Cards.units.token.mandalorian]);
  });
});
