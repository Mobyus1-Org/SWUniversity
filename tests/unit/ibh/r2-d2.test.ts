import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const offered = (g: ReturnType<typeof F.load>) => F.prompt(g)?.fromPlayIds ?? [];
const A = Cards.units.ibh.r2D2;
const B = Cards.units.ibh.r2D2049;

describe.each([["IBH_011", A], ["IBH_049", B]])("%s R2-D2", (_id, card) => {
  const setup = (ally: string) => F.load(F.board().WithGroundUnitForPlayer(1, card).WithGroundUnitForPlayer(1, ally)
    .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, BIG));

  it("On Attack with a Command unit: exhausts an enemy ground unit that costs 4 or less", async () => {
    const g = setup(MARINE);
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(offered(g)).toEqual([units(g, 2)[0].playId]);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].ready).toBe(false);
    expect(g.state.player2.base.damage).toBe(1);
  });

  it("without a Command unit nothing is exhausted", async () => {
    const g = setup(RACER);
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(units(g, 2)[0].ready).toBe(true);
    expect(g.state.player2.base.damage).toBe(1);
  });
});
