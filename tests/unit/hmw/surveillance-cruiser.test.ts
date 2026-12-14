import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const CRUISER = Cards.units.hmw.surveillanceCruiser;

const MATCHING_BASES = [
  ["Endor", Cards.bases.hmw.shieldGeneratorComplex],
  ["Kashyyyk", Cards.bases.hmw.kachirho],
  ["Naboo", Cards.bases.hmw.greatGrassPlains],
  ["Tatooine", Cards.bases.hmw.duneSea],
] as const;

async function playWithTheirBase(theirBase: string, myBase?: string) {
  let b = board().TheirBase(theirBase, 10).WithCardInHandForPlayer(1, CRUISER).WithCardInDeckForPlayer(1, MARINE);
  if (myBase) b = b.MyBase(myBase, 10);
  const g = load(b.Build());
  await F.playFromHand(g);
  return g;
}

// HMW_247 Surveillance Cruiser: "When Played: If an opponent controls an Endor, Kashyyyk, Naboo, or
// Tatooine base, draw a card."
describe("HMW_247 Surveillance Cruiser", () => {
  it.each(MATCHING_BASES)("draws a card when the opponent controls a %s base", async (_trait, base) => {
    const g = await playWithTheirBase(base);
    expect(g.state.player1.spaceArena.map(u => u.cardId)).toEqual([CRUISER]);
    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([MARINE]);
  });

  it("draws nothing when the opponent's base has none of those traits", async () => {
    const g = await playWithTheirBase(Cards.bases.common.green30HP);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.deck.map(c => c.cardId)).toEqual([MARINE]);
  });

  it("your OWN matching base does not count — it is the opponent's base that is read", async () => {
    const g = await playWithTheirBase(Cards.bases.common.green30HP, Cards.bases.hmw.shieldGeneratorComplex);
    expect(g.state.player1.hand).toHaveLength(0);
  });

  it("resolves its draw once (no double-apply from the play preview)", async () => {
    const g = load(board().TheirBase(Cards.bases.hmw.duneSea, 10).WithCardInHandForPlayer(1, CRUISER)
      .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    expect(g.state.player1.hand).toHaveLength(1);
    expect(g.state.player1.deck).toHaveLength(1);
  });
});
