import { beforeAll, describe, it, expect, vi } from "vitest";
// `@` aliases to ./src only, so pages/ must be reached relatively.
import handler from "../../../pages/api/internal/card-catalog";
import type { NextApiRequest, NextApiResponse } from "next";
import type { CardCatalogEntry } from "@/components/Shared/PuzzleBuilderPanel";

// The handler asks the implementation board which cards are Done; stand in for the database.
const board = vi.hoisted(() => ({ done: null as Set<string> | null }));
vi.mock("@/server/cards-impl/implemented-cards", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/cards-impl/implemented-cards")>()),
  loadImplementedCardIds: async () => board.done,
}));

// QA: "Surprise Strike (SHD) — the SOR version works, but there's no way to tell which is which
// when adding to hand." Two distinct cards, same title, neither with a subtitle, and the picker
// renders only the label.

async function fetchCatalog(): Promise<CardCatalogEntry[]> {
  let payload: { cards: CardCatalogEntry[] } | undefined;
  const res = {
    status: () => res,
    json: (body: unknown) => { payload = body as { cards: CardCatalogEntry[] }; return res; },
  } as unknown as NextApiResponse;
  await handler({ method: "GET" } as NextApiRequest, res);
  return payload!.cards;
}

describe("puzzle builder card catalog — label disambiguation", () => {
  let cards: CardCatalogEntry[] = [];
  beforeAll(async () => { cards = await fetchCatalog(); });
  const byId = (cardId: string) => cards.find(c => c.cardId === cardId)!;

  it("distinguishes the two Surprise Strikes by set code", () => {
    expect(byId("SOR_220").label).toBe("Surprise Strike (SOR)");
    expect(byId("SHD_231").label).toBe("Surprise Strike (SHD)");
  });

  it("leaves a card with a unique label untouched", () => {
    expect(byId("SEC_109").label).toBe("Diplomatic Envoy");
  });

  it("keeps the title — subtitle form for cards that have a subtitle", () => {
    expect(byId("SEC_048").label).toBe("Captain Rex — Into the Firefight");
  });

  it("no two entries from DIFFERENT sets share a label", () => {
    // Sets like IBH print several identical copies of a card under different ids; those are the
    // same card and choosing either is equivalent, so a shared label there is harmless. A label
    // shared ACROSS sets is the actual defect — two different cards, indistinguishable.
    const seen = new Map<string, string[]>();
    for (const c of cards) seen.set(c.label, [...(seen.get(c.label) ?? []), c.cardId]);

    const crossSet = [...seen.entries()].filter(([, ids]) =>
      new Set(ids.map(id => id.split("_")[0])).size > 1);
    expect(crossSet).toEqual([]);
  });

  it("every entry still has a non-empty label and a type", () => {
    expect(cards.every(c => c.label.trim().length > 0 && !!c.type)).toBe(true);
  });
});

describe("puzzle builder card catalog — not-implemented flag", () => {
  it("flags every card the board has not marked Done, and none that it has", async () => {
    board.done = new Set(["SOR_220"]);
    const cards = await fetchCatalog();
    expect(cards.find(c => c.cardId === "SOR_220")!.notImplemented).toBeUndefined();
    expect(cards.find(c => c.cardId === "SHD_231")!.notImplemented).toBe(true);
  });

  it("never flags tokens — they are not on the board and always work", async () => {
    board.done = new Set();
    const cards = await fetchCatalog();
    const tokens = cards.filter(c => c.label.endsWith("[Token]"));
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.every(c => c.notImplemented === undefined)).toBe(true);
  });

  it("flags nothing when the board cannot be read, rather than warning on every card", async () => {
    board.done = null;
    const cards = await fetchCatalog();
    expect(cards.some(c => c.notImplemented)).toBe(false);
  });
});
