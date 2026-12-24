import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const DELEGATE = Cards.units.sec.tradeFederationDelegates; // 3/4 Ground, Republic Official
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const deck = (b: ReturnType<typeof F.board>, p: 1 | 2, ...cards: string[]) =>
  cards.reduce((acc, c) => acc.WithCardInDeckForPlayer(p, c), b);
const C = Cards.events.sec.conveneTheSenate;

describe("SEC_128 Convene the Senate", () => {
  it("draws up to 2 Official units and creates a Spy token", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C), 1, DELEGATE, MARINE, DELEGATE));
    await play(g);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, DELEGATE));
    expect(F.ids(hand(g))).toEqual([DELEGATE, DELEGATE]);
    expect(F.ids(units(g))).toEqual([Cards.units.token.spy]);
  });

  it("may take nothing and still creates the Spy", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C), 1, DELEGATE, MARINE));
    await play(g);
    await g.chooseDeckSearchAsync(1, []);
    expect(hand(g)).toHaveLength(0);
    expect(units(g)).toHaveLength(1);
  });
});
