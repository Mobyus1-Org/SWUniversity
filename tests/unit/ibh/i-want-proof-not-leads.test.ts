import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const A = Cards.events.ibh.iWantProofNotLeads;
const B = Cards.events.ibh.iWantProofNotLeads102;

describe.each([["IBH_074", A], ["IBH_102", B]])("%s I Want Proof, Not Leads", (_id, card) => {
  it("draws 2, then discards a card", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, card)
      .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    await play(g);
    await g.chooseCardFromHandAsync(1, 0);
    expect(hand(g)).toHaveLength(1);
    expect(g.state.player1.discard).toHaveLength(2);
  });
});
