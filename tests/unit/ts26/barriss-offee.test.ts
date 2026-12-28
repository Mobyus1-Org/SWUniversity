import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const XP = Cards.upgrades.token.experience;
const kw = (g: G, u: { cardId: string; playId: string }, k: string, p: 1 | 2 = 1) => HasKeyword(u.cardId, k, u.playId, p);


const C = Cards.units.ts26.barrissOffee;
// TS26_78 Barriss Offee: "Hidden. When an enemy unit attacks: You may give an Experience token to that unit."
describe("TS26_78 Barriss Offee", () => {
  it("has Hidden", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(kw(g, units(g)[0], "Hidden")).toBe(true);
  });

  it("may give an Experience token to an attacking enemy unit (base attack)", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.yes(g, 2);
    expect(F.upgradeIds(units(g)[0])).toEqual([XP]);
    expect(me(g, 2).base.damage).toBe(4); // the token counts in this attack
  });

  it("also on an attack on a unit, and may be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, TOUGH).WithGroundUnitForPlayer(2, C).WithGroundUnitForPlayer(2, TOUGH));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[1].playId);
    await F.decline(g, 2);
    expect(F.upgradeIds(units(g)[0])).toEqual([]);
    expect(units(g, 2)[1].damage).toBe(3);
  });

  it("not offered when her own side attacks", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await F.attack(g, 1, units(g)[1].playId, "base");
    expect(F.prompt(g)).toBeFalsy();
  });
});
