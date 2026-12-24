import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const A = Cards.units.ibh.c3PO;
const B = Cards.units.ibh.c3PO041;

describe.each([["IBH_019", A], ["IBH_041", B]])("%s C-3PO", (_id, card) => {
  for (const [name, ally, drawn] of [["with", RACER, 1], ["without", CSF, 0]] as const) {
    it(`${name} a Cunning unit draws ${drawn}`, async () => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, card).WithGroundUnitForPlayer(1, ally)
        .WithCardInDeckForPlayer(1, MARINE));
      await play(g);
      expect(hand(g)).toHaveLength(drawn);
    });
  }
});
