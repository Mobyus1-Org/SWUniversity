import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7, Vehicle
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const C = Cards.units.ts26.wartimeProfiteer;

describe("TS26_76 Wartime Profiteer", () => {
  it("When Defeated: each opponent readies a resource", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, BIG));
    g.state.player2.resources.forEach(r => { r.ready = false; });
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(g.state.player2.resources.filter(r => r.ready)).toHaveLength(1);
  });
});
