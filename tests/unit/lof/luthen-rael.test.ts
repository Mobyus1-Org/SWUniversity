import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.lof.luthenRael;
const ITEM = Cards.upgrades.ash.bladeOfTalzin;

describe("LOF_068 Luthen Rael", () => {
  it("On Attack: draws an Item upgrade from the top 5", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, ITEM).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, ITEM));
    expect(F.ids(g.state.player1.hand)).toEqual([ITEM]);
    expect(g.state.player2.base.damage).toBe(4);
  });
});
