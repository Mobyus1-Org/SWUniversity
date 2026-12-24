import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.upgrades.sec.ambitionsReward;

describe("SEC_175 Ambition's Reward", () => {
  for (const owner of [1, 2] as const) {
    it(`attached to player ${owner}'s unit: you create the Spy token`, async () => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(owner, CSF));
      await play(g);
      await F.pick(g, 1, units(g, owner)[0].playId);
      expect(units(g).filter(u => u.cardId === Cards.units.token.spy)).toHaveLength(1);
    });
  }
});
