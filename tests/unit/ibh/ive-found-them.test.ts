import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const A = Cards.events.ibh.iveFoundThem;
const B = Cards.events.ibh.iveFoundThem025;

const EVENT = Cards.events.sor.strikeTrue;
describe.each([["IBH_009", A], ["IBH_025", B]])("%s I've Found Them", (_id, card) => {
  const setup = (...deck: string[]) => {
    let b = F.board().WithCardInHandForPlayer(1, card);
    for (const c of deck) b = b.WithCardInDeckForPlayer(1, c);
    return F.load(b);
  };

  it("draws the chosen unit and discards the other revealed cards", async () => {
    const g = setup(BIG, MARINE, EVENT, CSF);
    await play(g);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, CSF));
    expect(F.ids(hand(g))).toEqual([CSF]);
    expect(F.ids(g.state.player1.discard).sort()).toEqual([card, MARINE, EVENT].sort());
    expect(F.ids(g.state.player1.deck)).toEqual([BIG]);
  });

  it("the draw is not optional when a unit was revealed", async () => {
    const g = setup(EVENT, EVENT, CSF);
    await play(g);
    await g.chooseDeckSearchAsync(1, []);
    expect(F.ids(hand(g))).toEqual([CSF]);
  });

  it("with no unit revealed, discards all of them", async () => {
    const g = setup(EVENT, EVENT);
    await play(g);
    expect(hand(g)).toHaveLength(0);
    expect(g.state.player1.deck).toHaveLength(0);
    expect(g.state.player1.discard).toHaveLength(3);
  });
});
