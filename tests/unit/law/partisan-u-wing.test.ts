import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.law.partisanUWing;

describe("LAW_161 Partisan U-Wing", () => {
  for (const [name, defeat, credits] of [["after a friendly unit was defeated", true, 1], ["otherwise", false, 0]] as const) {
    it(`creates ${credits} Credit ${name}`, async () => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
        .WithGroundUnitForPlayer(2, BIG));
      if (defeat) {
        await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
        await g.dispatchAsync(2, "pass-action", {});
      }
      await play(g);
      expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(credits);
    });
  }
});
