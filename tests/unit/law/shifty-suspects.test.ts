import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const bases = () => F.board().MyBase(Cards.bases.common.blue30HP, 10).TheirBase(Cards.bases.common.green30HP, 10);
const C = Cards.units.law.shiftySuspects;

describe("LAW_197 Shifty Suspects", () => {
  it("On Attack: bases can't be healed for this phase", async () => {
    const g = F.load(bases().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, Cards.units.hmw.batcher));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.attack(g, 2, units(g, 2)[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(14); // Restore 1 did not heal
  });
});
