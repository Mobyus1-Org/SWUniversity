import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Rebel Trooper


const C = Cards.units.ts26.r2d2Raid;

// TS26_62 R2-D2: "Raid 2. When Played: You may deal 2 damage to a base. If you do, that base's controller draws a card."
describe("TS26_62 R2-D2", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE));

  it("has Raid 2", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(me(g, 2).base.damage).toBe(1 + 2); // 1 power + Raid 2
  });

  it("2 damage to the enemy base; its controller draws", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, "player2.base");
    expect(me(g, 2).base.damage).toBe(2);
    expect(me(g, 2).hand).toHaveLength(1);
    expect(me(g).hand).toHaveLength(0);
  });

  it("can target your own base (you draw)", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, "player1.base");
    expect(me(g).base.damage).toBe(2);
    expect(me(g).hand).toHaveLength(1);
  });

  it("may be declined", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(me(g, 2).base.damage).toBe(0);
    expect(me(g, 2).hand).toHaveLength(0);
  });
});
