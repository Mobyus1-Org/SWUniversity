import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.the8d8;

describe("ASH_118 8D8", () => {
  it("deals 1 to another friendly unit, then draws a unit from the top 5", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.groundArena[0].playId });
    await F.pick(g, 1, g.state.player1.groundArena[1].playId);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, MARINE));
    expect(g.state.player1.groundArena[1].damage).toBe(1);
    expect(F.ids(g.state.player1.hand)).toEqual([MARINE]);
  });
});
