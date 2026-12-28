import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.ts26.takeAim;

// TS26_83 Take Aim: "This event costs 1 resource less to play for each friendly leader unit. Attack with a unit. It gets +2/+0 and gains Saboteur for this attack."
describe("TS26_83 Take Aim", () => {
  it("the attacker gets +2/+0 for the attack", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(me(g, 2).base.damage).toBe(3 + 2);
  });

  it("the +2/+0 ends with the attack", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(F.power(units(g)[0])).toBe(3);
  });

  it("gains Saboteur: it may attack a unit past a Sentinel", async () => {
    const SENTINEL = Cards.units.shd.phaseIIIDarkTrooper; // 3/3 Sentinel
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, SENTINEL).WithGroundUnitForPlayer(2, TOUGH));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    await F.pick(g, 1, units(g, 2)[1].playId);
    expect(units(g, 2)[1].damage).toBe(5);
    expect(units(g, 2)[0].damage).toBe(0);
  });

  it("costs 1 less for each friendly leader unit", async () => {
    const spent = async (deployed: boolean) => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH));
      if (deployed) await g.deployLeaderAsync(1);
      if (deployed) await g.dispatchAsync(2, "pass-action", {});
      const before = me(g).resources.filter(r => r.ready).length;
      await g.playCardFromHandAsync(1, 0);
      return before - me(g).resources.filter(r => r.ready).length;
    };
    expect(await spent(true)).toBe(await spent(false) - 1);
  });
});
