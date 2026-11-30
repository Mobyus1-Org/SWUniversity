import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XP } = F;
const ISSUE = Cards.events.ic27.issueACommand;
const EVENT = Cards.events.sor.strikeTrue;

// IC27_087 Issue a Command: cost 4 Event. "Reveal the top card of your deck. If it's a unit, draw
// it. Give an Experience token to a friendly unit. Resource this event."
const game = (top: string, withUnit = true) => {
  let b = board().WithCardInHandForPlayer(1, ISSUE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, top);
  if (withUnit) b = b.WithGroundUnitForPlayer(1, MARINE);
  return load(b.Build());
};
// Plays it and answers the reveal's OK if one is shown.
async function play(g: ReturnType<typeof load>) {
  await F.playFromHand(g);
  if ((F.prompt(g)?.type as string) === "ViewCards") await g.chooseOptionAsync(1, "OK");
}

describe("IC27_087 Issue a Command", () => {
  it("a UNIT on top is drawn", async () => {
    const g = game(MARINE);
    const hand = g.state.player1.hand.length;
    await play(g);
    expect(g.state.player1.hand.length).toBe(hand - 1 + 1); // played Issue, drew the Marine
    expect(g.state.player1.hand.some(c => c.cardId === MARINE)).toBe(true);
  });

  it("a NON-unit on top stays on top of the deck, undrawn", async () => {
    const g = game(EVENT);
    const hand = g.state.player1.hand.length;
    await play(g);
    expect(g.state.player1.hand.length).toBe(hand - 1);
    expect(g.state.player1.deck[g.state.player1.deck.length - 1].cardId).toBe(EVENT);
  });

  it("gives an Experience token to the chosen friendly unit", async () => {
    const g = game(EVENT);
    await play(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(F.count(g.state.player1.groundArena[0], XP)).toBe(1);
  });

  it("resources itself instead of going to the discard pile", async () => {
    const g = game(EVENT);
    const res = g.state.player1.resources.length;
    await play(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.resources.length).toBe(res + 1);
    expect(g.state.player1.resources.some(r => r.cardId === ISSUE)).toBe(true);
    expect(g.state.player1.discard.some(c => c.cardId === ISSUE)).toBe(false);
  });

  it("no friendly unit: no Experience prompt, and it still resources itself", async () => {
    const g = game(EVENT, false);
    await play(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.resources.some(r => r.cardId === ISSUE)).toBe(true);
  });

  it("an empty deck: nothing revealed, the Experience token still goes out", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ISSUE).WithGroundUnitForPlayer(1, MARINE).Build());
    await play(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(F.count(g.state.player1.groundArena[0], XP)).toBe(1);
  });
});
