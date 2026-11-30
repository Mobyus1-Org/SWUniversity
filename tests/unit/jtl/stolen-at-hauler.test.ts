import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { DiscardPlayableCards } from "@/server/engine/card-playability";
const { board, load, playFromHand, pick, prompt, MARINE } = F;

// JTL_221 Stolen AT-Hauler — 4/5 Space, cost 3.
// "When Defeated: Choose an opponent. For this phase, they may play this unit from its owner's
//  discard pile for free."
const HAULER = Cards.units.jtl.stolenATHauler;
const spent = (g: ReturnType<typeof load>, p: 1 | 2) => (p === 1 ? g.state.player1 : g.state.player2).resources.filter(r => !r.ready).length;

/** P1 owns a Hauler that P2's Vanquish defeats. */
function defeated() {
  const g = load(board()
    .WithSpaceUnitForPlayer(1, HAULER)
    .WithCardInHandForPlayer(2, Cards.events.sor.vanquish)
    .FillResourcesForPlayer(2, MARINE, 14)
    .WithActivePlayer(2).Build());
  return g;
}

describe("JTL_221 Stolen AT-Hauler", () => {
  it("when it's defeated, the OPPONENT may play it from the owner's discard for free", async () => {
    const g = defeated();
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId], 2); // Vanquish P1's Hauler
    const hauler = g.state.player1.discard.find(c => c.cardId === HAULER)!;
    expect(hauler).toBeDefined();
    await g.dispatchAsync(1, "pass-action", {}); // P2 acts again on their next turn, same phase

    const before = spent(g, 2);
    await g.dispatchAsync(2, "play-card", { cardId: HAULER, fromZone: "Discard", playId: hauler.playId });

    expect(spent(g, 2)).toBe(before); // free
    expect(g.state.player2.spaceArena.some(u => u.cardId === HAULER)).toBe(true);
    expect(g.state.player1.discard.some(c => c.cardId === HAULER)).toBe(false);
  });

  it("the unit is CONTROLLED by the player who played it but still OWNED by its original owner", async () => {
    const g = defeated();
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId], 2);
    const hauler = g.state.player1.discard.find(c => c.cardId === HAULER)!;
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "play-card", { cardId: HAULER, fromZone: "Discard", playId: hauler.playId });
    const played = g.state.player2.spaceArena.find(u => u.cardId === HAULER)!;
    expect(played.controller).toBe(2);
    expect(played.owner).toBe(1);
  });

  it("the offer shows up for the opponent only (DiscardPlayableCards)", async () => {
    const g = defeated();
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId], 2);
    expect(DiscardPlayableCards(g.state, 2).map(c => c.cardId)).toContain(HAULER);
    expect(DiscardPlayableCards(g.state, 1).map(c => c.cardId)).not.toContain(HAULER);
  });

  it("the owner can't play it back from their own discard (control)", async () => {
    const g = defeated();
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId], 2);
    const hauler = g.state.player1.discard.find(c => c.cardId === HAULER)!;
    await g.dispatchAsync(1, "play-card", { cardId: HAULER, fromZone: "Discard", playId: hauler.playId });
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player1.spaceArena.some(u => u.cardId === HAULER)).toBe(false);
  });

  it("only for THIS phase: after the regroup the offer is gone", async () => {
    const g = defeated();
    g.state.player1.deck.push(...[MARINE, MARINE, MARINE].map(c => ({ cardId: c })));
    g.state.player2.deck.push(...[MARINE, MARINE, MARINE].map(c => ({ cardId: c })));
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId], 2);
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    // Regroup: each player resources a card, which ends the round and rebuilds the phase ledgers.
    await g.regroupResourceAsync(1, 0);
    await g.regroupResourceAsync(2, 0);
    expect(g.state.gamePhase).toBe("ActionPhase");
    expect(DiscardPlayableCards(g.state, 2).map(c => c.cardId)).not.toContain(HAULER);
  });

  it("a Hauler defeated on the OPPONENT's side gives the offer to ME, and it comes out of THEIR discard", async () => {
    const g = load(board()
      .WithSpaceUnitForPlayer(2, HAULER)
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    const hauler = g.state.player2.discard.find(c => c.cardId === HAULER)!;
    await g.dispatchAsync(2, "pass-action", {});
    const before = spent(g, 1);
    await g.dispatchAsync(1, "play-card", { cardId: HAULER, fromZone: "Discard", playId: hauler.playId });
    expect(spent(g, 1)).toBe(before);
    expect(g.state.player1.spaceArena.some(u => u.cardId === HAULER && u.owner === 2)).toBe(true);
    expect(prompt(g)).toBeNull();
  });

  it("when it's later defeated again, it goes to its OWNER's discard", async () => {
    const g = load(board()
      .WithSpaceUnitForPlayer(2, HAULER)
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    const hauler = g.state.player2.discard.find(c => c.cardId === HAULER)!;
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "play-card", { cardId: HAULER, fromZone: "Discard", playId: hauler.playId });
    await g.dispatchAsync(2, "pass-action", {});
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.spaceArena.find(u => u.cardId === HAULER)!.playId]);
    expect(g.state.player2.discard.some(c => c.cardId === HAULER)).toBe(true);
    expect(g.state.player1.discard.some(c => c.cardId === HAULER)).toBe(false);
  });
});
