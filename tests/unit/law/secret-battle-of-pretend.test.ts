import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const WAMPA = Cards.units.sor.wampa; // 4/5 Ground
const XWING = Cards.units.token.xWing; // 2/2 Space


const C = Cards.events.law.secretBattleOfPretend;
const TWO_ASPECT = Cards.units.ts26.zitonMoj; // Aggression, Cunning, Villainy — 3 aspects
// LAW_226 Secret Battle of Pretend: "Exhaust a friendly unit. If you do, for each different aspect it has, exhaust an enemy unit in the same arena."
describe("LAW_226 Secret Battle of Pretend", () => {
  it("exhausts one enemy per different aspect, in the same arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TWO_ASPECT)
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, TOUGH).WithGroundUnitForPlayer(2, WAMPA).WithGroundUnitForPlayer(2, MARINE)
      .WithSpaceUnitForPlayer(2, XWING));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    expect(units(g)[0].ready).toBe(false);
    await F.pick(g, 1, ...units(g, 2).slice(0, 3).map(u => u.playId));
    expect(units(g, 2).map(u => u.ready)).toEqual([false, false, false, true]);
    expect(space(g, 2)[0].ready).toBe(true);
  });

  it("takes as many as there are when fewer than the aspects", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TWO_ASPECT).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].ready).toBe(false);
  });

  it("needs a ready friendly unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE));
    units(g)[0].ready = false;
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
    expect(units(g, 2)[0].ready).toBe(true);
  });
});
