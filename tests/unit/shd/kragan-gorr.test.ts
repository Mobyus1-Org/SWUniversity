import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const XWING = Cards.units.token.xWing; // 2/2 Space
const SHIELD = Cards.upgrades.token.shield;


const C = Cards.units.shd.kraganGorr;
// SHD_241 Kragan Gorr: "When an enemy unit attacks your base: Give a Shield token to a friendly unit in the same arena as the attacker."
describe("SHD_241 Kragan Gorr", () => {
  it("shields a friendly unit in the attacker's arena", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C).WithGroundUnitForPlayer(2, TOUGH).WithSpaceUnitForPlayer(2, XWING));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(F.prompt(g)?.fromPlayIds).toEqual(units(g, 2).map(u => u.playId));
    await F.pick(g, 2, units(g, 2)[1].playId);
    expect(F.upgradeIds(units(g, 2)[1])).toEqual([SHIELD]);
    expect(me(g, 2).base.damage).toBe(3);
  });

  it("not on an attack against a unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(F.prompt(g)).toBeFalsy();
  });

  it("nothing when you have no unit in that arena", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, C));
    await F.attack(g, 1, space(g)[0].playId, "base");
    expect(F.prompt(g)).toBeFalsy();
    expect(me(g, 2).base.damage).toBe(2);
  });
});
