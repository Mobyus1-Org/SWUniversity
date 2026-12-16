import { connectToDatabase } from "@/server/db";
import { CardImplStatusModel } from "@/server/models/CardImplStatus";

/**
 * Which cards the implementation board calls Done — the source of truth for "this card works".
 * The puzzle editor uses it to warn when a puzzle contains a card the engine can't play correctly.
 */

const CACHE_TTL_MS = 60_000;
let cache: { at: number; ids: Set<string> } | null = null;

/** Done card ids, cached briefly. Returns null (not an empty set) when the board can't be read, so a DB hiccup never lights up every card as "not implemented". */
export async function loadImplementedCardIds(now: number = Date.now()): Promise<Set<string> | null> {
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.ids;
  try {
    await connectToDatabase();
    const rows = await CardImplStatusModel.find({ status: "done" }).select("cardId").lean();
    cache = { at: now, ids: new Set(rows.map((r) => r.cardId)) };
    return cache.ids;
  } catch (err) {
    console.error("implemented-cards: could not read the board", err);
    return null;
  }
}

/**
 * Adds `notImplemented: true` to every entry whose card is not Done. `null` (board unreadable)
 * flags nothing. Entries that are fine carry no key at all, which keeps the ~2400-card catalog small.
 */
export function markNotImplemented<T extends { cardId: string }>(
  entries: T[],
  implementedIds: Set<string> | null,
): (T & { notImplemented?: true })[] {
  if (!implementedIds) return entries.map((e) => ({ ...e }));
  return entries.map((e) => (implementedIds.has(e.cardId) ? { ...e } : { ...e, notImplemented: true as const }));
}
