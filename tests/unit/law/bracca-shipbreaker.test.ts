import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const deck = (b: ReturnType<typeof F.board>, p: 1 | 2, ...cards: string[]) =>
  cards.reduce((acc, c) => acc.WithCardInDeckForPlayer(p, c), b);
const C = Cards.units.law.braccaShipbreaker;

describe("LAW_192 Bracca Shipbreaker", () => {
  for (const cards of [1, 0]) {
    it(`On Attack with ${cards} card in deck: discards ${cards}`, async () => {
      const g = F.load(cards ? deck(F.board().WithGroundUnitForPlayer(1, C), 1, CSF) : F.board().WithGroundUnitForPlayer(1, C));
      await F.attack(g, 1, units(g)[0].playId, "base");
      expect(g.state.player1.discard).toHaveLength(cards);
      expect(g.state.player1.base.damage).toBe(0);
    });
  }
});
