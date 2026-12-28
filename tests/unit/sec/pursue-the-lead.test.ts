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


const C = Cards.events.sec.pursueTheLead;
const spies = (g: G) => units(g).filter(u => u.cardId === Cards.units.token.spy).length;
const choose = (g: G, id: string) => g.chooseOptionAsync(1, id);
// SEC_178 Pursue the Lead: "Choose a player. That player discards a card from their hand. If it costs 3 or less, create a Spy token."
describe("SEC_178 Pursue the Lead", () => {
  it("opponent discards a cheap card: a Spy for you", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE));
    await play(g);
    await choose(g, "2");
    await discardAt(g, 0, 2);
    expect(spies(g)).toBe(1);
  });

  it("a card costing more than 3 gives no Spy", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, TOUGH));
    await play(g);
    await choose(g, "2");
    await discardAt(g, 0, 2);
    expect(spies(g)).toBe(0);
  });

  it("may choose yourself", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(2, TOUGH));
    await play(g);
    await choose(g, "1");
    await discardAt(g, 0);
    expect(me(g).hand).toHaveLength(0);
    expect(spies(g)).toBe(1);
  });
});
