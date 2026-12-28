import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.units.shd.embo; // 3/4 Ground

// SHD_059 Embo: "When this unit completes an attack: If the defender was defeated, heal up to 2 damage from a unit."
describe("SHD_059 Embo", () => {
  it("heals up to 2 from a unit after defeating the defender", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(0);
    expect(units(g)[0].damage).toBe(3);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g)[0].playId);
    expect(units(g)[0].damage).toBe(1);
  });

  it("may be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await F.decline(g);
    expect(units(g)[0].damage).toBe(3);
  });

  it("does nothing when the defender survives", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(F.prompt(g)?.type).not.toBe("Option");
  });

  it("does nothing when attacking a base", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(F.prompt(g)).toBeFalsy();
  });
});
