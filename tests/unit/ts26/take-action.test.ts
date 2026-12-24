import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.takeAction;

describe("TS26_71 Take Action", () => {
  it("deals 3 damage to a unit, defeating it", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(0);
  });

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
