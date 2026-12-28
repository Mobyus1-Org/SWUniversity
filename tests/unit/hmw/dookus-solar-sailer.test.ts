import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });


const C = Cards.units.hmw.dookusSolarSailer;
const CHEAP = Cards.units.token.cloneTrooper; // token — no cost, counts as 1 or less
const ONE_DROP = Cards.units.sor.battlefieldMarine;

// HMW_154 Dooku's Solar Sailer: "When Played: If you control a unit that costs 1 or less, each opponent discards a card from their hand."
describe("HMW_154 Dooku's Solar Sailer", () => {
  it("an opponent discards a card of their choice when you control a cheap unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CHEAP).WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(2, TOUGH));
    await g.playCardFromHandAsync(1, 0);
    await discardAt(g, 1, 2);
    expect(me(g, 2).hand.map(c => c.cardId)).toEqual([MARINE]);
    expect(me(g, 2).discard.map(c => c.cardId)).toEqual([TOUGH]);
  });

  it("nothing happens without a unit that costs 1 or less", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, ONE_DROP).WithCardInHandForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g, 2).hand).toHaveLength(1);
  });

  it("an opponent with no hand discards nothing", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CHEAP));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeFalsy();
  });
});
