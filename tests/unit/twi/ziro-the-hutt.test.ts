import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const ready = (g: G, p: 1 | 2 = 1) => me(g, p).resources.filter(r => r.ready).length;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2


const C = Cards.units.twi.ziroTheHutt; // 2/8
// TWI_185 Ziro the Hutt: "When Played: For each opponent, you may exhaust a unit that player controls. On Attack: For each opponent, you may exhaust a resource that player controls."
describe("TWI_185 Ziro the Hutt", () => {
  it("When Played: may exhaust an enemy unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].ready).toBe(false);
  });

  it("When Played: may be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.decline(g);
    expect(units(g, 2)[0].ready).toBe(true);
  });

  it("On Attack: may exhaust an opponent's resource", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.yes(g, 1);
    expect(ready(g, 2)).toBe(13);
    expect(me(g, 2).base.damage).toBe(2);
  });

  it("On Attack: may be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.decline(g);
    expect(ready(g, 2)).toBe(14);
    expect(me(g, 2).base.damage).toBe(2);
  });
});
