import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.units.law.brokenHorn; // cost 5
const deck = (b: ReturnType<typeof F.board>) => b.WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, TOUGH);

// LAW_083 Broken Horn: "When Played: If you have fewer cards in hand than an opponent, draw a card. If you control fewer resources than an opponent, resource the top card of your deck."
describe("LAW_083 Broken Horn", () => {
  it("draws when you have fewer cards in hand", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE)));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(1);
  });

  it("resources the top card when you control fewer resources", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C)));
    me(g).resources.length = 13; // 13 vs their 14 (still enough to pay)
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).resources).toHaveLength(14);
    expect(me(g).resources[13].ready).toBe(false);
    expect(me(g).deck).toHaveLength(1);
  });

  it("does both when both conditions hold", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE)));
    me(g).resources.length = 13;
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(1);
    expect(me(g).resources).toHaveLength(14);
  });

  it("does neither with equal hands and resources", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C)));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(0);
    expect(me(g).resources).toHaveLength(14);
    expect(me(g).deck).toHaveLength(2);
  });
});
