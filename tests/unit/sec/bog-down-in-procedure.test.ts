import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.sec.bogDownInProcedure;
// SEC_234 Bog Down in Procedure: "Exhaust a unit. You may disclose Cunning. If you do, exhaust another unit."
describe("SEC_234 Bog Down in Procedure", () => {
  const setup = (card?: string) => {
    let b = F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, TOUGH);
    if (card) b = b.WithCardInHandForPlayer(1, card);
    return F.load(b);
  };

  it("exhausts a unit, then another after disclosing Cunning", async () => {
    const g = setup(Cards.events.sec.bogDownInProcedure);
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    await F.yes(g, 1);
    await discardAt(g, 0); // reveal (not discarded)
    expect(F.prompt(g)?.fromPlayIds).toEqual([units(g, 2)[1].playId]);
    await F.pick(g, 1, units(g, 2)[1].playId);
    expect(units(g, 2).map(u => u.ready)).toEqual([false, false]);
    expect(me(g).hand).toHaveLength(1);
  });

  it("may skip the disclose", async () => {
    const g = setup(Cards.events.sec.bogDownInProcedure);
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    await F.decline(g);
    expect(units(g, 2).map(u => u.ready)).toEqual([false, true]);
  });

  it("no Cunning card, no offer", async () => {
    const g = setup(MARINE);
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.prompt(g)).toBeFalsy();
  });
});
