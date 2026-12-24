import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ash.perseverance;

describe("ASH_089 Perseverance", () => {
  it("heals 3 damage from a unit and gives it a Shield token", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF, true, 5));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    expect(units(g)[0].damage).toBe(2);
    expect(F.upgradeIds(units(g)[0])).toEqual([Cards.upgrades.token.shield]);
  });
});
