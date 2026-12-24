import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.fervor;

describe("TS26_72 Fervor", () => {
  it("readies a unit, then deals 3 damage to a unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE, false)
      .WithGroundUnitForPlayer(2, CSF));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g)[0].ready).toBe(true);
    expect(units(g, 2)[0].damage).toBe(3);
  });

  it("the damage can defeat a unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(0);
  });
});
