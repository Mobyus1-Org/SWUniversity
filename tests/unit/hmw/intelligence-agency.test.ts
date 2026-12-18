import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import { HasFortify } from "@/server/engine/card-db/keyword-dictionaries.ts/fortify";

// HMW_205 Intelligence Agency (Upgrade, cost 1, Cunning/Villainy, Fortification) —
//   "Fortify (Attach this to your base, not a unit.)"
//   "Attached base gains: 'You may look at the top card of your deck at any time.'"
//   "When Played: Look at an opponent's hand. You may discard a card from it. If you do, they
//    draw a card."
//
// The base's "look at the top card at any time" is not game state — it is a view rule, covered in
// tests/unit/engine/top-deck-peek.test.ts (PeekableTopCard, which the Puzzles UI renders from).

const AGENCY = Cards.upgrades.hmw.intelligenceAgency;
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;
const XWING = Cards.units.sor.allianceXWing;
const TURTLE = Cards.units.ash.dinosaurTurtle;

function setup() {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP)
    .MyLeader(Cards.leaders.sor.directorKrennic)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, 14)
    .WithActivePlayer(1)
    .WithCardInHandForPlayer(1, AGENCY);
}

const res = (g: GameTestAdapter) => g.lastDispatchResponse?.resolutionNeeded as
  { type?: string; mustDiscard?: boolean; optionalDiscard?: boolean; thenDrawForTarget?: boolean } | undefined;

async function playAgency(g: GameTestAdapter) {
  await g.playCardFromHandAsync(1, 0);
  await g.dispatchAsync(1, "choose-target", { targetPlayIds: ["player1.base"] }); // Fortify host
}

describe("HMW_205 Intelligence Agency", () => {
  it("has Fortify", () => {
    expect(HasFortify(AGENCY)).toBe(true);
  });

  it("attaches to the base and offers a look at the opponent's hand with an optional discard", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInHandForPlayer(2, WAMPA).Build());

    await playAgency(g);

    expect((g.state.player1.base.upgrades ?? []).map(u => u.cardId)).toEqual([AGENCY]);
    expect(res(g)?.type).toBe("PeekHand");
    expect(res(g)?.optionalDiscard).toBe(true);
    expect(res(g)?.thenDrawForTarget).toBe(true);
  });

  it("discarding a card sends it to its owner's discard and that opponent draws a card", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      setup()
        .WithCardInHandForPlayer(2, WAMPA)
        .WithCardInHandForPlayer(2, XWING)
        .WithCardInDeckForPlayer(2, TURTLE)
        .Build(),
    );

    await playAgency(g);
    await g.dispatchAsync(1, "choose-target", { targetIndices: [0] }); // the Wampa

    expect(g.state.player2.discard.map(c => c.cardId)).toEqual([WAMPA]);
    expect(g.state.player2.hand.map(c => c.cardId)).toEqual([XWING, TURTLE]);
    expect(g.state.player2.deck).toHaveLength(0);
    expect(res(g)).toBeUndefined();
  });

  it("declining leaves the hand and deck alone — no discard, so no draw", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      setup()
        .WithCardInHandForPlayer(2, WAMPA)
        .WithCardInDeckForPlayer(2, TURTLE)
        .Build(),
    );

    await playAgency(g);
    expect(res(g)?.type).toBe("PeekHand"); // the prompt really was pending
    await g.dispatchAsync(1, "choose-target", { targetIndices: [] });

    expect(g.state.player2.hand.map(c => c.cardId)).toEqual([WAMPA]);
    expect(g.state.player2.discard).toHaveLength(0);
    expect(g.state.player2.deck.map(c => c.cardId)).toEqual([TURTLE]);
    expect((g.state.player1.base.upgrades ?? []).map(u => u.cardId)).toEqual([AGENCY]);
  });

  it("an empty opposing hand has nothing to look at: no prompt, and the upgrade still attaches", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(2, TURTLE).Build());

    await playAgency(g);

    expect(res(g)).toBeUndefined();
    expect((g.state.player1.base.upgrades ?? []).map(u => u.cardId)).toEqual([AGENCY]);
    expect(g.state.player2.deck.map(c => c.cardId)).toEqual([TURTLE]);
  });
});
