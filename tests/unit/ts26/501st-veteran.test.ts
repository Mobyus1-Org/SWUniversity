import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const C = Cards.units.ts26.veteran501st;

describe("TS26_20 501st Veteran", () => {
  for (const [damage, only] of [[0, true], [1, false]] as const) {
    it(`with ${damage} damage it ${only ? "has" : "lacks"} Sentinel`, async () => {
      const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, C, true, damage)
        .WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE));
      await g.dispatchAsync(2, "initiate-attack", { playId: units(g, 2)[0].playId });
      expect(offered(g).includes(units(g)[1].playId)).toBe(!only);
    });
  }

  it("has Grit and Raid 1", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C, true, 2));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(4); // 0 printed + 2 Grit + 1 Raid + 1 (this board's leader buffs damaged units)
  });
});
