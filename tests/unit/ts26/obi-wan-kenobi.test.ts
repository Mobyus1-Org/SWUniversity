import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const DELEGATE = Cards.units.sec.tradeFederationDelegates; // 3/4 Ground, Republic Official
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const bases = () => F.board().MyBase(Cards.bases.common.blue30HP, 10).TheirBase(Cards.bases.common.green30HP, 10);
const C = Cards.units.ts26.obiWanKenobi;

describe("TS26_40 Obi-Wan Kenobi", () => {
  for (const [name, attacker, damage] of [["another Republic unit", DELEGATE, 9], ["a non-Republic unit", MARINE, 10]] as const) {
    it(`Restore for ${name}: own base ends at ${damage}`, async () => {
      const g = F.load(bases().WithGroundUnitForPlayer(1, attacker).WithGroundUnitForPlayer(1, C));
      await F.attack(g, 1, units(g)[0].playId, "base");
      expect(g.state.player1.base.damage).toBe(damage);
    });
  }

  it("does not restore for himself", async () => {
    const g = F.load(bases().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(10);
  });
});
