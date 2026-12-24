import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const XP = Cards.upgrades.token.experience;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.law.combatExercise;

describe("LAW_165 Combat Exercise", () => {
  for (const [ready, tokens] of [[true, 2], [false, 0]] as const) {
    it(`on a ${ready ? "ready" : "exhausted"} unit gives ${tokens} Experience tokens`, async () => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE, ready));
      await play(g);
      await F.pick(g, 1, units(g)[0].playId);
      expect(F.upgradeIds(units(g)[0])).toEqual(Array(tokens).fill(XP));
      expect(units(g)[0].ready).toBe(false);
    });
  }
});
