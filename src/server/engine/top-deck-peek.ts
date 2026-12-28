import { Unit } from "@/server/engine/unit";
import type { Card } from "@/lib/engine/core-models";
import type { PlayerState } from "@/lib/engine/game";

/**
 * Upgrades that grant their base "You may look at the top card of your deck at any time."
 * HMW_205 Intelligence Agency.
 */
const TOP_CARD_PEEK_BASE_UPGRADES = ["HMW_205"];

/**
 * The top card of `player`'s deck when they may look at it at any time, else null.
 *
 * "Look at" is not game state: the client already holds both decks, so the rule is only WHO may
 * see the card, and the UI renders from this. It is pure and dependency-free (like
 * `DiscardPlayPermission`) so the client and the tests share it. The top of a deck is the END of
 * its array. It reads the player's OWN base, so an opponent's grant never reveals this deck.
 */
export function PeekableTopCard(player: Pick<PlayerState, "base" | "deck"> & Partial<Pick<PlayerState, "groundArena">>): Card | null {
  // LAW_094 Hondo Ohnaka grants the same from the ground arena.
  const granted = (player.base.upgrades ?? []).some(u => TOP_CARD_PEEK_BASE_UPGRADES.includes(u.cardId))
    || (player.groundArena ?? []).some(u => u.cardId === "LAW_094" && !Unit.FromInterface(u).LostAbilities());
  if (!granted || player.deck.length === 0) return null;
  return player.deck[player.deck.length - 1];
}
