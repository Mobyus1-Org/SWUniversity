import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import { PeekableTopCard } from "@/server/engine/top-deck-peek";

// HMW_205 Intelligence Agency — "Attached base gains: 'You may look at the top card of your deck at
// any time.'" The engine keeps no "looked at" state: the client is handed every deck, so the rule
// is just WHO may see the top card, and the UI asks this one function. The top of a deck is the
// END of its array.

const AGENCY = Cards.upgrades.hmw.intelligenceAgency;
const BACTA = Cards.upgrades.hmw.bactaTank; // another Fortify upgrade that grants nothing of the sort
const WAMPA = Cards.units.sor.wampa;
const TURTLE = Cards.units.ash.dinosaurTurtle;
const MARINE = Cards.units.sor.battlefieldMarine;

const up = (cardId: string, owner: 1 | 2) => ({ cardId, playId: "@", owner, controller: owner });

function setup() {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP)
    .MyLeader(Cards.leaders.sor.directorKrennic)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, 14)
    .WithActivePlayer(1)
    // P1's deck, bottom → top: WAMPA, TURTLE (TURTLE is the top card)
    .WithCardInDeckForPlayer(1, WAMPA)
    .WithCardInDeckForPlayer(1, TURTLE);
}

describe("HMW_205 Intelligence Agency — look at the top card of your deck at any time", () => {
  it("shows the top card (the END of the deck array) once the Agency is on your base", () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithUpgradesOnBaseForPlayer(1, [up(AGENCY, 1)]).Build());

    expect(PeekableTopCard(g.state.player1)?.cardId).toBe(TURTLE);
  });

  it("control: with no Agency on the base the top card stays hidden", () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    expect(PeekableTopCard(g.state.player1)).toBeNull();
  });

  it("control: a different Fortify upgrade on the base grants no peek", () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithUpgradesOnBaseForPlayer(1, [up(BACTA, 1)]).Build());

    expect(PeekableTopCard(g.state.player1)).toBeNull();
  });

  it("it is YOUR base's ability: the opponent's Agency does not reveal your deck", () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithUpgradesOnBaseForPlayer(2, [up(AGENCY, 2)]).Build());

    expect(PeekableTopCard(g.state.player1)).toBeNull();
  });

  it("an empty deck has no top card to look at", () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      new GameStateBuilder()
        .MyBase(Cards.bases.common.blue30HP)
        .MyLeader(Cards.leaders.sor.directorKrennic)
        .TheirBase(Cards.bases.common.green30HP)
        .TheirLeader(Cards.leaders.sor.sabineWren)
        .WithUpgradesOnBaseForPlayer(1, [up(AGENCY, 1)])
        .Build(),
    );

    expect(PeekableTopCard(g.state.player1)).toBeNull();
  });

  it("follows the deck: after a draw the next card is the one on top", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithUpgradesOnBaseForPlayer(1, [up(AGENCY, 1)]).Build());

    expect(PeekableTopCard(g.state.player1)?.cardId).toBe(TURTLE);
    g.state.player1.hand.push(g.state.player1.deck.pop()!); // a draw
    expect(PeekableTopCard(g.state.player1)?.cardId).toBe(WAMPA);
  });

  it("works end to end: playing the Agency from hand turns the peek on", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInHandForPlayer(1, AGENCY).Build());

    expect(PeekableTopCard(g.state.player1)).toBeNull();
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: ["player1.base"] });

    expect(PeekableTopCard(g.state.player1)?.cardId).toBe(TURTLE);
  });
});
