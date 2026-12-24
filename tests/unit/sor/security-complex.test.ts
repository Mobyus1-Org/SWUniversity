import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const SHIELD = Cards.upgrades.token.shield;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const C = Cards.bases.sor.securityComplex;

describe("SOR_019 Security Complex", () => {
  it("Epic Action: gives a Shield token to a non-leader unit, once", async () => {
    const g = F.load(F.board().MyBase(C).WithGroundUnitForPlayer(2, CSF));
    await g.useBaseAbilityAsync(1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([SHIELD]);
    expect(g.state.player1.base.epicActionUsed).toBe(true);
  });
});
