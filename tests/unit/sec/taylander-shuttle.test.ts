import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const C = Cards.units.sec.taylanderShuttle;

describe("SEC_115 Taylander Shuttle", () => {
  for (const [initiative, spies] of [[1, 1], [2, 0]] as const) {
    it(`initiative with player ${initiative}: ${spies} Spy on attack`, async () => {
      const g = F.load(F.board().WithInitiativePlayerBeing(initiative).WithSpaceUnitForPlayer(1, C));
      await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
      expect(units(g)).toHaveLength(spies);
      expect(g.state.player2.base.damage).toBe(2);
    });
  }
});
