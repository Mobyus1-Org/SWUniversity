import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const bases = () => F.board().MyBase(Cards.bases.common.blue30HP, 10).TheirBase(Cards.bases.common.green30HP, 10);
const C = Cards.units.ts26.wartimeRefugee;

describe("TS26_43 Wartime Refugee", () => {
  it("On Attack: the opponent heals 1 damage from their base", async () => {
    const g = F.load(bases().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(11); // 10 - 1 + 2
  });
});
