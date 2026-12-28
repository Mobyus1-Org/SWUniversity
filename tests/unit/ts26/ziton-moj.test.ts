import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const kw = (g: G, u: { cardId: string; playId: string }, k: string, p: 1 | 2 = 1) => HasKeyword(u.cardId, k, u.playId, p);


const C = Cards.units.ts26.zitonMoj;
// TS26_29 Ziton Moj: "Ambush. On Attack: For each player, deal 1 damage to a unit that player controls."
describe("TS26_29 Ziton Moj", () => {
  it("has Ambush", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(kw(g, units(g)[0], "Ambush")).toBe(true);
  });

  it("deals 1 damage to one of your units and one of theirs", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH).WithGroundUnitForPlayer(2, TOUGH));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.pick(g, 1, units(g)[1].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g)[1].damage).toBe(1);
    expect(units(g, 2)[0].damage).toBe(1);
    expect(me(g, 2).base.damage).toBe(4);
  });

  it("with no enemy unit only the friendly pick is made", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.pick(g, 1, units(g)[0].playId);
    expect(units(g)[0].damage).toBe(1);
    expect(me(g, 2).base.damage).toBeGreaterThan(0);
  });
});
