import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ash.consortiumStarViper;

describe("ASH_122 Consortium StarViper", () => {
  for (const [initiative, damage] of [[1, 8], [2, 10]] as const) {
    it(`initiative with player ${initiative}: own base ends at ${damage} damage after it attacks`, async () => {
      const g = F.load(F.board().MyBase(Cards.bases.common.blue30HP, 10).WithInitiativePlayerBeing(initiative)
        .WithSpaceUnitForPlayer(1, C));
      await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
      expect(g.state.player1.base.damage).toBe(damage);
    });
  }
});
