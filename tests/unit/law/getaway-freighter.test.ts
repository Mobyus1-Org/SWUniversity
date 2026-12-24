import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const C = Cards.units.law.getawayFreighter;

describe("LAW_155 Getaway Freighter", () => {
  for (const [name, ground, credits] of [["with", true, 1], ["without", false, 0]] as const) {
    it(`On Attack ${name} a ground unit: ${credits} Credit`, async () => {
      let b = F.board().WithSpaceUnitForPlayer(1, C);
      if (ground) b = b.WithGroundUnitForPlayer(1, MARINE);
      const g = F.load(b);
      await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
      expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(credits);
      expect(g.state.player2.base.damage).toBe(1);
    });
  }
});
