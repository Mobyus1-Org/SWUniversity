import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.ts26.removeTheChip;
const CLONE = Cards.units.token.cloneTrooper;

// TS26_69 Remove the Chip: "Deal 2 damage to a unit. If it's a Clone, ready it."
describe("TS26_69 Remove the Chip", () => {
  it("deals 2 damage to the chosen unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].damage).toBe(2);
  });

  it("readies a Clone it damages", async () => {
    const xp = (n: number) => Array.from({ length: n }, () => ({ cardId: Cards.upgrades.token.experience, playId: "@", owner: 1 as const, controller: 1 as const }));
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CLONE).WithUpgradesOnGroundUnitForPlayer(1, 0, xp(2)));
    units(g)[0].ready = false;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    expect(units(g)[0].ready).toBe(true);
  });

  it("control: a non-Clone stays exhausted", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH));
    units(g)[0].ready = false;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    expect(units(g)[0].ready).toBe(false);
  });

  it("can defeat a damaged unit (lethal)", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    units(g, 2)[0].damage = 1;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(0);
  });
});
