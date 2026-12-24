import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const SHIELD = Cards.upgrades.token.shield;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.takeCover;

describe("TS26_47 Take Cover", () => {
  for (const [damage, left] of [[5, 2], [0, 0]] as const) {
    it(`heals up to 3 of ${damage} damage and gives a Shield token`, async () => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF, true, damage));
      await play(g);
      await F.pick(g, 1, units(g)[0].playId);
      expect(units(g)[0].damage).toBe(left);
      expect(F.upgradeIds(units(g)[0])).toEqual([SHIELD]);
    });
  }

  it("costs 1 less for each friendly leader unit", async () => {
    const spent = async (deployed: boolean) => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
      if (deployed) await g.deployLeaderAsync(1);
      if (deployed) await g.dispatchAsync(2, "pass-action", {});
      const before = g.state.player1.resources.filter(r => r.ready).length;
      await g.playCardFromHandAsync(1, 0);
      return before - g.state.player1.resources.filter(r => r.ready).length;
    };
    expect(await spent(true)).toBe(await spent(false) - 1);
  });
});
