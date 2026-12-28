import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.upgrades.ts26.fieryAlliance;

// TS26_25 Fiery Alliance: "When Played: You may deal 1 damage to another friendly unit and attack with it."
describe("TS26_25 Fiery Alliance", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH).WithGroundUnitForPlayer(1, MARINE));
  const playOnFirst = async (g: G) => { await g.playCardFromHandAsync(1, 0); await F.pick(g, 1, units(g)[0].playId); };

  it("1 damage to another friendly unit, which then attacks", async () => {
    const g = setup();
    await playOnFirst(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g)[1].playId);
    await g.chooseBaseAsync(1, 2);
    expect(units(g)[1].damage).toBe(1);
    expect(me(g, 2).base.damage).toBe(4); // 3 power +1: the fixture leader (Krennic) buffs damaged units
    expect(units(g)[1].ready).toBe(false);
  });

  it("the host is not an option", async () => {
    const g = setup();
    await playOnFirst(g);
    await F.yes(g, 1);
    expect(F.prompt(g)?.fromPlayIds).toEqual([units(g)[1].playId]);
  });

  it("may be declined", async () => {
    const g = setup();
    await playOnFirst(g);
    await F.decline(g);
    expect(units(g)[1].damage).toBe(0);
    expect(units(g)[1].ready).toBe(true);
  });

  it("a unit the damage defeats does not attack", async () => {
    const g = setup();
    units(g)[1].damage = 2;
    await playOnFirst(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g)[1].playId);
    expect(units(g)).toHaveLength(1);
    expect(F.prompt(g)?.type).not.toBe("Target");
  });

  it("an exhausted friendly unit still takes the damage but cannot attack", async () => {
    const g = setup();
    units(g)[1].ready = false;
    await playOnFirst(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g)[1].playId);
    expect(units(g)[1].damage).toBe(1);
    expect(me(g, 2).base.damage).toBe(0);
  });
});
