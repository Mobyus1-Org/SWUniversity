import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ash.admiralAckbar;

describe("ASH_110 Admiral Ackbar", () => {
  it("may defeat itself to play space units costing 5 or less combined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.sor.tieLnFighter).WithCardInDeckForPlayer(1, Cards.units.sor.tieLnFighter));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.sor.tieLnFighter));
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player1.spaceArena).toHaveLength(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.sor.tieLnFighter));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
