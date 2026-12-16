import type { NextApiRequest, NextApiResponse } from "next";

import { methodNotAllowed } from "@/server/auth/http";
import { IsInScopeBoardCard } from "@/server/engine/card-db/card-scope";
import { GetAllCardIds, CardTitle, CardSubtitle, CardType } from "@/server/engine/card-db/generated";
import type { CardCatalogEntry } from "@/components/Shared/PuzzleBuilderPanel";
import { loadImplementedCardIds, markNotImplemented } from "@/server/cards-impl/implemented-cards";

type Response = { cards: CardCatalogEntry[] } | { error: string };

/**
 * Sets the puzzle editor offers. Hand-maintained, and a set missing from BOTH this and
 * EXCLUDED_SETS is silently absent from the editor — which is how the HMW preview cards went
 * unplaceable despite generating and playing correctly. `card-catalog-sets.test.ts` fails when a
 * new set belongs to neither list, so the next one has to be classified rather than forgotten.
 */
export { CATALOG_SETS, EXCLUDED_SETS } from "@/server/engine/card-db/card-scope";

// Token units available in the puzzle builder (ground / space)
// One id per DISTINCT token, not one per printing — Experience and Shield are reprinted in most
// sets and the picker only needs the canonical copy of each.
export const TOKEN_UNIT_IDS = [
  "TWI_T01", // Battle Droid (Ground)
  "TWI_T02", // Clone Trooper (Ground)
  "SEC_T01", // Spy (Ground)
  "ASH_T01", // Mandalorian (Ground) — enters play Shielded
  "HMW_T03", // Beast (Ground)
  "JTL_T01", // TIE Fighter (Space)
  "JTL_T02", // X-Wing (Space)
];

// Token upgrades available in the puzzle builder
export const TOKEN_UPGRADE_IDS = [
  "SOR_T01", // Experience (+1/+1)
  "SOR_T02", // Shield
  "ASH_T02", // Advantage (+1/+0, defeated when its unit's attack or defense ends)
  "HMW_T02", // Weakness (−1/−1)
];

export default async function handler(
  request: NextApiRequest,
  response: NextApiResponse<Response>,
) {
  if (request.method !== "GET") {
    return methodNotAllowed(response, "GET");
  }

  const named = GetAllCardIds()
    .filter(IsInScopeBoardCard)
    .map((cardId) => {
      const title = CardTitle(cardId);
      const subtitle = CardSubtitle(cardId);
      const label = subtitle ? `${title} — ${subtitle}` : title;
      return { cardId, label, type: CardType(cardId) };
    })
    .filter((entry) => entry.label.trim().length > 0);

  // Distinct cards can share a label outright — "Surprise Strike" is a different card in SOR and
  // SHD, neither has a subtitle, and the picker showed only the label, so they were impossible to
  // tell apart when adding to a hand. Suffix the set code on collisions ONLY, so the vast majority
  // of entries stay clean.
  const labelCounts = new Map<string, number>();
  for (const entry of named) labelCounts.set(entry.label, (labelCounts.get(entry.label) ?? 0) + 1);

  const labelled: CardCatalogEntry[] = named
    .map((entry) => (labelCounts.get(entry.label)! > 1
      ? { ...entry, label: `${entry.label} (${entry.cardId.split("_")[0]})` }
      : entry))
    .sort((a, b) => a.label.localeCompare(b.label));

  // Cards the implementation board hasn't marked Done get `notImplemented`, which the editor turns
  // into a warning triangle. Tokens aren't on the board and always work, so they're never flagged.
  const regularCards: CardCatalogEntry[] = markNotImplemented(labelled, await loadImplementedCardIds());

  const tokenCards: CardCatalogEntry[] = [
    ...TOKEN_UNIT_IDS,
    ...TOKEN_UPGRADE_IDS,
  ].map((cardId) => ({
    cardId,
    label: `${CardTitle(cardId)} [Token]`,
    type: CardType(cardId),
  }));

  return response.status(200).json({ cards: [...regularCards, ...tokenCards] });
}
