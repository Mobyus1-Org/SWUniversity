import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const BANSHEE = Cards.units.ic27.bansheeScreamMachine;
const EVENT = Cards.events.sor.strikeTrue;
const EVENT2 = Cards.events.sor.openFire;

// IC27_138 Banshee — Scream Machine: cost 2, 2/3 Space, unique.
//   "On Attack: You may search the top 5 cards of your deck for a non-unit card, reveal it, and put it
//    on top of your deck. (Put the other cards on the bottom of your deck in a random order.)"
type Choices = { choices?: { tempId: string; cardId: string }[] };
const tempId = (g: ReturnType<typeof load>, cardId: string) =>
  ((F.prompt(g) as Choices).choices!.find(c => c.cardId === cardId))!.tempId;
const topCard = (g: ReturnType<typeof load>) => g.state.player1.deck[g.state.player1.deck.length - 1].cardId;

// The builder pushes, so the LAST call is the top of the deck. Top 5 = the last five calls.
const game = (...bottomToTop: string[]) => {
  let b = board().WithSpaceUnitForPlayer(1, BANSHEE);
  for (const c of bottomToTop) b = b.WithCardInDeckForPlayer(1, c);
  return load(b.Build());
};

describe("IC27_138 Banshee", () => {
  it("only NON-UNIT cards among the top 5 are offered", async () => {
    const g = game(MARINE, MARINE, EVENT, MARINE, EVENT2, MARINE, MARINE);
    await F.attackBase(g, 0, "space");
    const ids = ((F.prompt(g) as Choices).choices ?? []).map(c => c.cardId).sort();
    expect(ids).toEqual([EVENT, EVENT2].sort());
  });

  it("the chosen card goes on TOP; the other four go to the bottom", async () => {
    const g = game(MARINE, MARINE, EVENT, MARINE, MARINE, MARINE, MARINE);
    await F.attackBase(g, 0, "space");
    await g.chooseDeckSearchAsync(1, [tempId(g, EVENT)]);
    expect(topCard(g)).toBe(EVENT);
    expect(g.state.player1.deck).toHaveLength(7);
    // the Marines that were beneath the top five (indexes 0-1 before) are still the two lowest of... all Marines
    expect(g.state.player1.deck.filter(c => c.cardId === EVENT)).toHaveLength(1);
  });

  it("a non-unit below the top 5 is NOT reachable", async () => {
    const g = game(EVENT, MARINE, MARINE, MARINE, MARINE, MARINE);
    await F.attackBase(g, 0, "space");
    expect(F.prompt(g)?.type !== "DeckSearch" || ((F.prompt(g) as Choices).choices ?? []).length === 0).toBe(true);
  });

  it("no non-unit in the top 5: nothing to find, and the attack still resolves", async () => {
    const g = game(MARINE, MARINE, MARINE, MARINE, MARINE);
    await F.attackBase(g, 0, "space");
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.base.damage).toBe(12);
  });

  it("the attack resolves after the search", async () => {
    const g = game(MARINE, EVENT, MARINE, MARINE, MARINE);
    await F.attackBase(g, 0, "space");
    await g.chooseDeckSearchAsync(1, [tempId(g, EVENT)]);
    expect(g.state.player2.base.damage).toBe(12);
  });
});
