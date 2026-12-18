import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";

// LAW_136 Syndicate Spice Runner (Unit, cost 2, 2/2 Ground, Command/Villainy)
//   "When Played: Search the top 3 cards of your deck for an Underworld unit, reveal it, and draw
//    it. (Put the other cards on the bottom of your deck in a random order.)"

const RUNNER = Cards.units.law.syndicateSpiceRunner;
const SPACER = Cards.units.sor.cartelSpacer;        // Underworld unit
const MARINE = Cards.units.sor.battlefieldMarine;   // not Underworld
const WAMPA = Cards.units.sor.wampa;

describe("LAW_136 Syndicate Spice Runner", () => {
  it("offers only Underworld units among the top 3, and draws the pick", async () => {
    const g = new GameTestAdapter();
    // bottom → top: WAMPA (4th from top, out of reach), SPACER, MARINE, MARINE
    g.loadNewState(board().WithCardInHandForPlayer(1, RUNNER).WithCardInDeckForPlayer(1, SPACER) // placed so it is OUT of the top 3 below
      .WithCardInDeckForPlayer(1, WAMPA).WithCardInDeckForPlayer(1, SPACER).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("DeckSearch");
    const eligible = (prompt(g) as unknown as { choices: { tempId: string; cardId: string }[] }).choices;
    expect(eligible.map(c => c.cardId)).toEqual([SPACER]); // the SPACER inside the top 3, not the buried one
    await g.chooseDeckSearchAsync(1, [eligible[0].tempId]);

    expect(ids(g.state.player1.hand)).toEqual([SPACER]);
    expect(g.state.player1.deck).toHaveLength(4); // 5 - 1 drawn; the two others went to the bottom
  });

  it("with no Underworld unit in the top 3 there is no prompt and the deck is untouched", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RUNNER).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, WAMPA).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.hand).toHaveLength(0);
    expect(ids(g.state.player1.deck)).toEqual([MARINE, WAMPA]);
  });
});
