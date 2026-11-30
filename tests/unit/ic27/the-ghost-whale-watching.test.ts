import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const GHOST = Cards.units.ic27.theGhostWhaleWatching;
const WAMPA = Cards.units.sor.wampa; // 4/5 Overwhelm

// IC27_122 The Ghost — Whale Watching: cost 7, 7/7 Space, unique.
//   "Overwhelm"
//   "When a friendly unit deals damage to an enemy base: If you have 7 or fewer cards in your hand,
//    draw a card."
const game = (handSize: number, extra: (b: ReturnType<typeof board>) => ReturnType<typeof board> = b => b) => {
  let b = board().WithSpaceUnitForPlayer(1, GHOST).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE);
  for (let i = 0; i < handSize; i++) b = b.WithCardInHandForPlayer(1, MARINE);
  return load(extra(b).Build());
};
const hand = (g: ReturnType<typeof load>) => g.state.player1.hand.length;

describe("IC27_122 The Ghost — Whale Watching", () => {
  it("has Overwhelm", () => {
    const g = game(0);
    expect(HasOverwhelm(GHOST, g.state.player1.spaceArena[0].playId, 1, "x", 2)).toBe(true);
  });

  it("her OWN base hit draws a card (hand 3 → 4)", async () => {
    const g = game(3);
    await F.attackBase(g, 0, "space");
    expect(hand(g)).toBe(4);
  });

  it("ANOTHER friendly unit hitting the base draws too", async () => {
    const g = game(3, b => b.WithGroundUnitForPlayer(1, MARINE));
    await F.attackBase(g, 0, "ground");
    expect(hand(g)).toBe(4);
  });

  it("exactly 7 cards in hand still draws (boundary)", async () => {
    const g = game(7);
    await F.attackBase(g, 0, "space");
    expect(hand(g)).toBe(8);
  });

  it("8 cards in hand: no draw", async () => {
    const g = game(8);
    await F.attackBase(g, 0, "space");
    expect(hand(g)).toBe(8);
  });

  it("attacking a UNIT (no base damage) draws nothing", async () => {
    const g = game(3, b => b.WithGroundUnitForPlayer(2, MARINE));
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId, "space");
    expect(hand(g)).toBe(3);
  });

  it("Overwhelm excess from a friendly unit counts as damage to the base", async () => {
    const g = game(3, b => b.WithGroundUnitForPlayer(1, WAMPA).WithGroundUnitForPlayer(2, MARINE));
    const idx = g.state.player1.groundArena.findIndex(u => u.cardId === WAMPA);
    await F.attackUnit(g, idx, g.state.player2.groundArena[0].playId);
    expect(hand(g)).toBe(4);
  });

  it("the OPPONENT's units hitting their enemy base (yours) do not draw for you", async () => {
    const g = game(3, b => b.WithGroundUnitForPlayer(2, MARINE));
    await g.dispatchAsync(1, "pass-action", {});
    await g.attackWithGroundUnitAsync(2, 0);
    await g.chooseBaseAsync(2, 1);
    expect(hand(g)).toBe(3);
  });
});
