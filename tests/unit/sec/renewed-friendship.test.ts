import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.sec.renewedFriendship;

describe("SEC_105 Renewed Friendship", () => {
  it("returns a unit from your discard pile and creates 2 Spy tokens", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(1, CSF));
    await play(g);
    await F.pick(g, 1, g.state.player1.discard.find(c => c.cardId === CSF)!.playId);
    expect(F.ids(hand(g))).toEqual([CSF]);
    expect(units(g)).toHaveLength(2);
  });

  it("with no unit to return still creates the Spies", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(units(g)).toHaveLength(2);
  });
});
