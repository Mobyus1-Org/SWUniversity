import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const deck = (b: ReturnType<typeof F.board>, p: 1 | 2, ...cards: string[]) =>
  cards.reduce((acc, c) => acc.WithCardInDeckForPlayer(p, c), b);
const C = Cards.events.shd.remnantReserves;

describe("SHD_093 Remnant Reserves", () => {
  const setup = () => F.load(deck(F.board().WithCardInHandForPlayer(1, C), 1, MARINE, CSF, RACER, Cards.upgrades.sec.ambitionsReward));

  it("draws the chosen cards, offering only eligible ones", async () => {
    const g = setup();
    await play(g);
    expect(F.searchChoices(g).map(c => c.cardId).sort()).toEqual([MARINE, CSF, RACER].sort());
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, MARINE, CSF, RACER));
    expect(F.ids(hand(g)).sort()).toEqual([MARINE, CSF, RACER].sort());
  });

  it("may take nothing", async () => {
    const g = setup();
    await play(g);
    await g.chooseDeckSearchAsync(1, []);
    expect(hand(g)).toHaveLength(0);
  });
});
