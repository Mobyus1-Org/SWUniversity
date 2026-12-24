import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.lof.jediKnight;

describe("LOF_145 Jedi Knight", () => {
  for (const [initiative, damage] of [[1, 2], [2, 0]] as const) {
    it(`initiative with player ${initiative}: the enemy takes ${damage}`, async () => {
      const g = F.load(F.board().WithInitiativePlayerBeing(initiative).WithCardInHandForPlayer(1, C)
        .WithGroundUnitForPlayer(2, CSF));
      await play(g);
      if (damage > 0) await F.pick(g, 1, units(g, 2)[0].playId);
      expect(units(g, 2)[0].damage).toBe(damage);
    });
  }
});
