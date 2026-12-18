import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt } from "../priority-fixtures";

// HMW_180 Stormchaser (Unit, cost 2, 3/2 Ground, Aggression)
//   "When Played: You may reveal a Disaster card from your hand. If you do or if there's a Disaster
//    card in your discard pile, draw a card."

const STORMCHASER = Cards.units.hmw.stormchaser;
const DISASTER = Cards.events.hmw.torrent;   // Disaster
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;

const withDeck = () => board().WithCardInHandForPlayer(1, STORMCHASER).WithCardInDeckForPlayer(1, WAMPA);

describe("HMW_180 Stormchaser", () => {
  it("a Disaster card in your DISCARD pile draws a card with no reveal needed", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(withDeck().WithCardInDiscardForPlayer(1, DISASTER).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([WAMPA]);
  });

  it("a Disaster card in your HAND may be revealed to draw a card", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(withDeck().WithCardInHandForPlayer(1, DISASTER).Build());

    await g.playCardFromHandAsync(1, 0); // Stormchaser is index 0
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);

    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([DISASTER, WAMPA]);
  });

  it("declining the reveal draws nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(withDeck().WithCardInHandForPlayer(1, DISASTER).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([DISASTER]);
    expect(g.state.player1.deck).toHaveLength(1);
  });

  it("with no Disaster in hand or discard there is no offer and no draw", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(withDeck().WithCardInHandForPlayer(1, MARINE).WithCardInDiscardForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([MARINE]);
  });

  it("control: the OPPONENT's discard does not count", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(withDeck().WithCardInDiscardForPlayer(2, DISASTER).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.hand).toHaveLength(0);
  });
});
