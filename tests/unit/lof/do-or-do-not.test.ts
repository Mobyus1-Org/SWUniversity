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
const C = Cards.events.lof.doOrDoNot;

describe("LOF_175 Do or Do Not", () => {
  const setup = (force: boolean) => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C), 1, MARINE, CSF, CSF));
    F.setForce(g, 1, force);
    return g;
  };

  it("using the Force draws 2", async () => {
    const g = setup(true);
    await play(g);
    await F.yes(g, 1);
    expect(hand(g)).toHaveLength(2);
    expect(g.state.player1.supplemental.forceToken).toBe(false);
  });

  it("declining draws 1", async () => {
    const g = setup(true);
    await play(g);
    await F.decline(g);
    expect(hand(g)).toHaveLength(1);
  });

  it("without the Force draws 1", async () => {
    const g = setup(false);
    await play(g);
    expect(hand(g)).toHaveLength(1);
  });
});
