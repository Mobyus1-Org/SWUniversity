import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const ready = (g: G, p: 1 | 2 = 1) => me(g, p).resources.filter(r => r.ready).length;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.ts26.recklessLanding;
// TS26_32 Reckless Landing: "Play a unit from your hand. It costs 4 resources less. Deal 4 damage to it."
describe("TS26_32 Reckless Landing", () => {
  const playFromOffer = (g: G) => g.dispatchAsync(1, "choose-target", { targetZones: ["Hand"], targetPlayers: [1], targetIndices: [0] });

  it("plays the unit for 4 less and deals 4 damage to it", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, TOUGH));
    await play(g);
    const before = ready(g);
    await playFromOffer(g);
    expect(units(g)[0].cardId).toBe(TOUGH);
    expect(units(g)[0].damage).toBe(4);
    expect(before - ready(g)).toBeLessThanOrEqual(2); // 4 cost - 4 (+ any aspect penalty)
  });

  it("the unit can be defeated by the damage", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE));
    await play(g);
    await playFromOffer(g);
    expect(units(g)).toHaveLength(0);
    expect(me(g).discard.map(c => c.cardId)).toContain(MARINE);
  });

  it("a later unit is not damaged", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, TOUGH).WithCardInHandForPlayer(1, TOUGH));
    await play(g);
    await playFromOffer(g);
    await g.dispatchAsync(2, "pass-action", {});
    await play(g);
    expect(units(g)[1].damage).toBe(0);
  });
});
