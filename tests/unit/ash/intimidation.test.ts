import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ash.intimidation;

describe("ASH_185 Intimidation", () => {
  for (const [name, owner, unit, drawn] of [["your 4-power unit", 1, RACER, 2], ["your 3-power unit", 1, MARINE, 0], ["an enemy 4-power unit", 2, RACER, 0]] as const) {
    it(`with ${name}: draws ${drawn}`, async () => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(owner, unit)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
      await play(g);
      expect(hand(g)).toHaveLength(drawn);
    });
  }
});
