import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.ts26.fearlessAttack;

// TS26_84 Fearless Attack: "Attack with a unit. It gets +1/+0 for this attack for each unit controlled by the defending player."
describe("TS26_84 Fearless Attack", () => {
  it("gets +1/+0 per enemy unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, TOUGH).WithGroundUnitForPlayer(2, TOUGH).WithSpaceUnitForPlayer(2, Cards.units.sor.cartelSpacer));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].damage).toBe(3 + 3);
  });

  it("with no enemy units it is a plain attack", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(me(g, 2).base.damage).toBe(3);
  });

  it("does not count your own units", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, TOUGH));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(me(g, 2).base.damage).toBe(3);
  });
});
