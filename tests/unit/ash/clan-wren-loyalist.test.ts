import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.clanWrenLoyalist;

describe("ASH_107 Clan Wren Loyalist", () => {
  it("draws a card sharing a Trait with a unit you control", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, Cards.units.ash.onyxCinder));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, MARINE));
    expect(F.ids(g.state.player1.hand)).toEqual([MARINE]);
  });
});
