import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.units.twi.aggrievedParliamentarian;

// TWI_252 Aggrieved Parliamentarian: "When Played: Choose an opponent. They shuffle their discard pile and put it on the bottom of their deck."
describe("TWI_252 Aggrieved Parliamentarian", () => {
  it("moves the opponent's whole discard pile under their deck", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(2, MARINE)
      .WithCardInDiscardForPlayer(2, TOUGH).WithCardInDeckForPlayer(2, Cards.units.sor.wampa));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g, 2).discard).toHaveLength(0);
    expect(me(g, 2).deck).toHaveLength(3);
    // the top of the deck (array end) is untouched; the two discards sit beneath it
    expect(me(g, 2).deck[2].cardId).toBe(Cards.units.sor.wampa);
    expect(me(g, 2).deck.slice(0, 2).map(c => c.cardId).sort()).toEqual([MARINE, TOUGH].sort());
  });

  it("leaves your own discard pile alone", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).discard.map(c => c.cardId)).toEqual([MARINE]);
  });
});
