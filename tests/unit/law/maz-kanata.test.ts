import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.law.mazKanata;

describe("LAW_074 Maz Kanata", () => {
  it("plays an Underworld unit cheaper after attacking, and bottoms it at regroup", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.shd.ephantMon));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.shd.ephantMon));
    expect(g.state.player1.groundArena[1].ready).toBe(true);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(F.ids(g.state.player1.groundArena)).toEqual([C]);
  });
});
