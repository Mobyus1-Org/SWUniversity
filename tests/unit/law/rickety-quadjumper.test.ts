import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const C = Cards.units.law.ricketyQuadjumper;

describe("LAW_115 Rickety Quadjumper", () => {
  const setup = (top: string) => F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
    .WithCardInDeckForPlayer(1, top));

  it("revealing a non-unit gives an Experience token to another unit", async () => {
    const g = setup(Cards.events.sor.strikeTrue);
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.yes(g, 1);
    await F.pick(g, 1, units(g)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toEqual([Cards.upgrades.token.experience]);
    expect(g.state.player1.deck).toHaveLength(1);
  });

  it("revealing a unit gives nothing", async () => {
    const g = setup(CSF);
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.yes(g, 1);
    expect(F.upgradeIds(units(g)[0])).toEqual([]);
  });

  it("may be declined", async () => {
    const g = setup(Cards.events.sor.strikeTrue);
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.decline(g);
    expect(F.upgradeIds(units(g)[0])).toEqual([]);
    expect(g.state.player2.base.damage).toBe(1);
  });
});
