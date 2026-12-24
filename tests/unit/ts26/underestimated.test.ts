import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const offered = (g: ReturnType<typeof F.load>) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.upgrades.ts26.underestimated;

describe("TS26_79 Underestimated", () => {
  it("attaches only to a unit that costs 4 or less", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C)
      .WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    expect(offered(g).sort()).toEqual([units(g)[0].playId, units(g, 2)[0].playId].sort());
    await F.pick(g, 1, units(g)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toEqual([C]);
    expect(F.power(units(g)[0])).toBe(5);
  });
});
