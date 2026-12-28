import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Rebel Trooper
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const WAMPA = Cards.units.sor.wampa; // Creature


const C = Cards.upgrades.hmw.localSupport;

// HMW_148 Local Support: "When Played: Reveal the top card of your deck. If it shares a trait with a friendly unit, draw it."
describe("HMW_148 Local Support", () => {
  const play = async (g: G) => { await g.playCardFromHandAsync(1, 0); await F.pick(g, 1, units(g)[0].playId); };

  it("draws the revealed card when it shares a trait with a friendly unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE));
    await play(g);
    expect(me(g).hand.map(c => c.cardId)).toEqual([MARINE]);
    expect(me(g).deck).toHaveLength(0);
  });

  it("leaves it on top when no trait is shared", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(1, WAMPA));
    await play(g);
    expect(me(g).hand).toHaveLength(0);
    expect(me(g).deck.map(c => c.cardId)).toEqual([WAMPA]);
  });

  it("an enemy unit's traits do not count", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH).WithGroundUnitForPlayer(2, WAMPA).WithCardInDeckForPlayer(1, WAMPA));
    await play(g);
    expect(me(g).hand).toHaveLength(0);
  });

  it("does nothing with an empty deck", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await play(g);
    expect(me(g).hand).toHaveLength(0);
    expect(F.upgradeIds(units(g)[0])).toContain(C);
  });
});
