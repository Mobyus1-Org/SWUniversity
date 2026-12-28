import { PlayerId } from "@/lib/engine/core-models";
import { GameState } from "@/lib/engine/game";
import { CardTitle, CardTraits } from "@/server/engine/card-db/generated";
import { DiscardCardFromDeck, DiscardFromTopOfDeck, GetPlayer } from "@/server/engine/core-functions";
import { ChooseOnePending, PendingResolution } from "@/server/engine/pending-resolution";

/**
 * "Look at / discard from the top of your deck, then choose" prompts. The top of the deck is the END
 * of the array, so a position counted from the top is `length - 1 - position`.
 */

/** LAW_237 Qui-Gon Jinn — "Look at the top 3 cards of your deck. You may discard 1 of them." */
export function buildLookThreeDiscard(game: GameState, player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const top = GetPlayer(game, player).deck.slice(-3).reverse();
  if (top.length === 0) return continuation;
  return {
    type: "choose-one", cardId: "LAW_237", player,
    options: [...top.map((c, i) => ({ id: String(i), label: `Discard ${CardTitle(c.cardId)}` })), { id: "none", label: "Discard nothing" }],
    continuation,
  } satisfies ChooseOnePending;
}

/** "Put the rest back on top in any order": asks which goes next, until one card is left to place. */
function buildTopOrder(game: GameState, player: PlayerId, count: number, placed: number, continuation: PendingResolution | null): PendingResolution | null {
  if (count - placed < 2) return continuation;
  const deck = GetPlayer(game, player).deck;
  const options = [];
  for (let i = placed; i < count; i++) {
    options.push({ id: String(i), label: `${CardTitle(deck[deck.length - 1 - i].cardId)} ${placed === 0 ? "on top" : "next"}` });
  }
  return { type: "choose-one", cardId: "LAW_237_order", player, options, data: { count, placed }, continuation } satisfies ChooseOnePending;
}

/** "Discard 3 cards from your deck. You may return one of them …" (LAW_194 to hand, LAW_026 to the top of the deck). */
export function buildDiscardThreeReturn(game: GameState, log: string[], player: PlayerId, sourceCardId: "LAW_194" | "LAW_026",
  continuation: PendingResolution | null): PendingResolution | null {
  const count = DiscardFromTopOfDeck(game, player, 3, log, sourceCardId).length;
  const eligible = GetPlayer(game, player).discard.slice(0, count)
    .filter(c => sourceCardId !== "LAW_194" || CardTraits(c.cardId).includes("Underworld"));
  if (eligible.length === 0) return continuation;
  return {
    type: "choose-one", cardId: sourceCardId, player,
    options: [...eligible.map(c => ({ id: c.playId, label: `Return ${CardTitle(c.cardId)}` })), { id: "none", label: "Return nothing" }],
    continuation,
  } satisfies ChooseOnePending;
}

export function resolveDeckLookChoice(game: GameState, log: string[], pending: ChooseOnePending, optionId: string): PendingResolution | null {
  const next = pending.continuation ?? null;
  const p = GetPlayer(game, pending.player);
  switch (pending.cardId) {
    case "LAW_237": {
      let count = Math.min(3, p.deck.length);
      if (optionId !== "none" && DiscardCardFromDeck(game, pending.player, Number(optionId), log, "LAW_237")) count--;
      return buildTopOrder(game, pending.player, count, 0, next);
    }
    case "LAW_237_order": {
      const count = Number(pending.data!.count);
      const placed = Number(pending.data!.placed);
      const [card] = p.deck.splice(p.deck.length - 1 - Number(optionId), 1);
      p.deck.splice(p.deck.length - placed, 0, card);
      return buildTopOrder(game, pending.player, count, placed + 1, next);
    }
    default: { // LAW_194 / LAW_026
      const index = p.discard.findIndex(c => c.playId === optionId);
      if (index === -1) return next;
      const [card] = p.discard.splice(index, 1);
      if (pending.cardId === "LAW_194") p.hand.push({ cardId: card.cardId });
      else p.deck.push({ cardId: card.cardId });
      log.push(`${CardTitle(pending.cardId)}: returned ${CardTitle(card.cardId)} to ${pending.cardId === "LAW_194" ? "hand" : "the top of the deck"}.`);
      return next;
    }
  }
}
