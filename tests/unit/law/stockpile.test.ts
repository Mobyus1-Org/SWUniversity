import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2


const C = Cards.events.law.stockpile;

// LAW_171 Stockpile: "Resource this event and the top card of your deck."
describe("LAW_171 Stockpile", () => {
  it("resources itself and the top card of the deck, both exhausted", async () => {
    const top = Cards.units.sor.consularSecurityForce;
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, top));
    const before = me(g).resources.length;
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).resources).toHaveLength(before + 2);
    expect(me(g).resources.some(r => r.cardId === C && !r.ready)).toBe(true);
    expect(me(g).resources.some(r => r.cardId === top && !r.ready)).toBe(true);
    expect(me(g).discard.map(c => c.cardId)).not.toContain(C);
    expect(me(g).deck.map(c => c.cardId)).toEqual([MARINE]);
  });

  it("still resources itself when the deck is empty", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    const before = me(g).resources.length;
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).resources).toHaveLength(before + 1);
  });
});
