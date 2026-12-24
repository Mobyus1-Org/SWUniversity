import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const A = Cards.units.ibh.admiralOzzel;
const B = Cards.units.ibh.admiralOzzel085;

describe.each([["IBH_082", A], ["IBH_085", B]])("%s Admiral Ozzel", (_id, card) => {
  it("When Defeated: the opponent discards a card", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, card).WithCardInHandForPlayer(2, MARINE)
      .WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await g.chooseCardFromHandAsync(2, 0);
    expect(units(g)).toHaveLength(0);
    expect(hand(g, 2)).toHaveLength(0);
  });
});
