import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.ornFreeTaa;
const LAW = Cards.events.sec.emergencyPowers;

describe("SEC_112 Orn Free Taa", () => {
  it("gets +1/+0 for each Law card in your discard", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDiscardForPlayer(1, LAW).WithCardInDiscardForPlayer(1, LAW));
    expect(F.power(g.state.player1.groundArena[0])).toBe(2);
  });

  it("searches the top 10 for a Law card and draws it", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, LAW).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, LAW));
    expect(F.ids(g.state.player1.hand)).toEqual([LAW]);
  });
});
