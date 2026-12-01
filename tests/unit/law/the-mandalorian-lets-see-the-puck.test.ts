import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, count, SHIELD, MARINE } = F;

// LAW_052 The Mandalorian — Let's See the Puck: 6/5 Ground, cost 6.
// "When Played: Draw a card. When you draw 1 or more cards during the action phase: Give a Shield token to this unit."
const MANDO = Cards.units.law.theMandalorianLetsSeeThePuck;
const BLACK_ONE = Cards.units.ic27.blackOne; // WP: draw a card

const deck = (b: ReturnType<typeof board>) => b.WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE);

describe("LAW_052 The Mandalorian (Let's See the Puck)", () => {
  it("When Played: draws a card — and that draw Shields him", async () => {
    const g = load(deck(board().WithCardInHandForPlayer(1, MANDO)).Build());
    const hand = g.state.player1.hand.length;
    await playFromHand(g, 0);
    expect(g.state.player1.hand.length).toBe(hand); // −1 played, +1 drawn
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("a LATER draw during the action phase Shields him again", async () => {
    const g = load(deck(board().WithGroundUnitForPlayer(1, MANDO).WithCardInHandForPlayer(1, BLACK_ONE)).Build());
    await playFromHand(g, 0);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("control: the OPPONENT drawing does not Shield him", async () => {
    const g = load(deck(board().WithGroundUnitForPlayer(1, MANDO).WithGroundUnitForPlayer(2, MARINE)
      .WithCardInHandForPlayer(2, BLACK_ONE).FillResourcesForPlayer(2, MARINE, 14).WithCardInDeckForPlayer(2, MARINE)).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(0);
  });

  it("control: with an empty deck nothing is drawn, so no Shield", async () => {
    const g = load(board().WithCardInHandForPlayer(1, MANDO).Build());
    g.state.player1.deck.length = 0;
    await playFromHand(g, 0);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(0);
  });
});
