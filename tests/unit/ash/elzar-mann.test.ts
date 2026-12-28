import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.elzarMann;

describe("ASH_224 Elzar Mann", () => {
  it("gives up to 5 Advantage, then the opponent searches twice that for an event", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(2, Cards.events.lof.goIntoHiding));
    await g.playCardFromHandAsync(1, 0);
    const marine = g.state.player1.groundArena[0].playId;
    await g.chooseOptionAsync(1, marine);
    await g.chooseOptionAsync(1, "done");
    await g.chooseDeckSearchAsync(2, F.searchIdsFor(g, Cards.events.lof.goIntoHiding));
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    expect(F.ids(g.state.player2.hand)).toEqual([Cards.events.lof.goIntoHiding]);
  });
});
