import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const PATROL = Cards.events.jtl.commencePatrol;

// JTL_205 Commence Patrol (Event, cost 1): "Put another card in a discard pile on the bottom of its
// owner's deck. If you do, create an X-Wing token."
describe("JTL_205 Commence Patrol", () => {
  it("puts the chosen discard card on the bottom of its OWNER's deck and creates an X-Wing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PATROL)
      .WithCardInDiscardForPlayer(2, MARINE).WithCardInDeckForPlayer(2, CSF).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.discard[0].playId]);
    expect(g.state.player2.discard.some(c => c.cardId === MARINE)).toBe(false);
    expect(g.state.player2.deck[0].cardId).toBe(MARINE); // index 0 = bottom
    expect(g.state.player2.deck[g.state.player2.deck.length - 1].cardId).not.toBe(MARINE); // top untouched
    expect(g.state.player1.spaceArena).toHaveLength(1);
    expect(g.state.player1.spaceArena[0].cardId).toBe(F.XWING);
  });

  it("works on your own discard pile", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PATROL).WithCardInDiscardForPlayer(1, MARINE).Build());
    const deckBefore = g.state.player1.deck.length;
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.discard.find(c => c.cardId === MARINE)!.playId]);
    expect(g.state.player1.deck.length).toBe(deckBefore + 1);
    expect(g.state.player1.deck[0].cardId).toBe(MARINE);
  });

  it("with no other card in any discard pile, no X-Wing is created", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PATROL).Build());
    await F.playFromHand(g);
    expect(g.state.player1.spaceArena).toHaveLength(0);
  });
});
