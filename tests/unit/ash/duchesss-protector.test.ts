import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const C = Cards.units.ash.duchesssProtector;

describe("ASH_058 Duchess's Protector", () => {
  it("When Defeated: creates a Mandalorian token", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, BIG));
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(units(g).map(u => u.cardId)).toEqual([Cards.units.token.mandalorian]);
  });
});
