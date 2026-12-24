import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const deck = (b: ReturnType<typeof F.board>, p: 1 | 2, ...cards: string[]) =>
  cards.reduce((acc, c) => acc.WithCardInDeckForPlayer(p, c), b);
const C = Cards.events.shd.crippleAuthority;

describe("SHD_156 Cripple Authority", () => {
  it("draws a card; an opponent with more resources discards one", async () => {
    const g = F.load(deck(F.board().FillResourcesForPlayer(2, MARINE, 2).WithCardInHandForPlayer(1, C)
      .WithCardInHandForPlayer(2, CSF), 1, MARINE));
    await play(g);
    await g.chooseCardFromHandAsync(2, 0);
    expect(hand(g)).toHaveLength(1);
    expect(hand(g, 2)).toHaveLength(0);
  });

  it("with equal resources nobody discards", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, CSF), 1, MARINE));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
    expect(hand(g, 2)).toHaveLength(1);
  });
});
