import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.sec.oppressionBreedsRebellion;

// SEC_158 Oppression Breeds Rebellion: "If a friendly unit was defeated while attacking this phase, draw 3 cards."
describe("SEC_158 Oppression Breeds Rebellion", () => {
  const deck = (b: ReturnType<typeof F.board>) => { for (let i = 0; i < 4; i++) b = b.WithCardInDeckForPlayer(1, MARINE); return b; };

  it("draws 3 when a friendly attacker was defeated in its attack", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, TOUGH)));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId); // 3/3 into a 3/7: dies
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(3);
  });

  it("draws nothing when no friendly unit was defeated", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C)));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(0);
  });

  it("an enemy unit defeated while attacking does not count", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(1, TOUGH)));
    await g.dispatchAsync(1, "pass-action", {});
    await F.attack(g, 2, units(g, 2)[0].playId, units(g)[0].playId); // their Marine attacks the 3/7 and dies
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(0);
  });

  it("a friendly unit defeated while DEFENDING does not count", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, TOUGH)));
    await g.dispatchAsync(1, "pass-action", {});
    await F.attack(g, 2, units(g, 2)[0].playId, units(g)[0].playId); // the 3/7 attacks and kills the Marine defender
    expect(units(g)).toHaveLength(0);
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(0);
  });
});
