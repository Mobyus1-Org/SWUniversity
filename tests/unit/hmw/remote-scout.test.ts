import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";

// HMW_085 Remote Scout (Unit, cost 2, 1/3 Ground, Vigilance, Imperial/Trooper)
//   "When Played: Search the top 8 cards of your deck for an upgrade, reveal it, and draw it.
//    (Put the other cards on the bottom of your deck in a random order.)"

const SCOUT = Cards.units.hmw.remoteScout;
const UPGRADE = Cards.upgrades.hmw.bactaTank;      // an Upgrade
const UPGRADE_B = Cards.upgrades.hmw.trapField;    // a second Upgrade
const MARINE = Cards.units.sor.battlefieldMarine;  // not an upgrade
const WAMPA = Cards.units.sor.wampa;

describe("HMW_085 Remote Scout", () => {
  it("offers only upgrades among the top 8, and draws the pick", async () => {
    const g = new GameTestAdapter();
    // Added bottom → top. UPGRADE_B is 9th from the top (out of reach); UPGRADE sits inside the top 8.
    g.loadNewState(
      board()
        .WithCardInHandForPlayer(1, SCOUT)
        .WithCardInDeckForPlayer(1, UPGRADE_B)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithCardInDeckForPlayer(1, UPGRADE)
        .WithCardInDeckForPlayer(1, MARINE)
        .Build(),
    );

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)?.type).toBe("DeckSearch");
    const eligible = (prompt(g) as unknown as { choices: { tempId: string; cardId: string }[] }).choices;
    expect(eligible.map(c => c.cardId)).toEqual([UPGRADE]); // not the buried UPGRADE_B, not the units
    await g.chooseDeckSearchAsync(1, [eligible[0].tempId]);

    expect(ids(g.state.player1.hand)).toEqual([UPGRADE]);
    expect(g.state.player1.deck).toHaveLength(8); // 9 - 1 drawn
    expect(g.state.player1.deck.some(c => c.cardId === UPGRADE_B)).toBe(true);
  });

  it("the unchosen top-8 cards go to the bottom of the deck", async () => {
    const g = new GameTestAdapter();
    // bottom → top: UPGRADE_B (9th, out of reach), 7 Marines, UPGRADE. The top 8 are UPGRADE + the Marines.
    let b = board().WithCardInHandForPlayer(1, SCOUT).WithCardInDeckForPlayer(1, UPGRADE_B);
    for (let i = 0; i < 7; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
    g.loadNewState(b.WithCardInDeckForPlayer(1, UPGRADE).Build());

    await g.playCardFromHandAsync(1, 0);
    const eligible = (prompt(g) as unknown as { choices: { tempId: string; cardId: string }[] }).choices;
    await g.chooseDeckSearchAsync(1, [eligible[0].tempId]);

    const deck = g.state.player1.deck; // index 0 = bottom, last = top
    expect(deck).toHaveLength(8);
    expect(deck[deck.length - 1].cardId).toBe(UPGRADE_B); // the card that was 9th down is now on top
    expect(deck.slice(0, 7).every(c => c.cardId === MARINE)).toBe(true); // the 7 unchosen sit beneath it
  });

  it("with no upgrade in the top 8 there is no prompt and the deck is untouched", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board()
        .WithCardInHandForPlayer(1, SCOUT)
        .WithCardInDeckForPlayer(1, UPGRADE) // 9th from the top
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE)
        .Build(),
    );

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.deck).toHaveLength(9);
    expect(g.state.player1.deck[0].cardId).toBe(UPGRADE);
  });

  it("an empty deck is a quiet no-op", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, SCOUT).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.groundArena.map(u => u.cardId)).toEqual([SCOUT]);
  });
});
