import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";


describe("SEC_097 Beloved Orator", () => {
  it("creates a Spy", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.sec.belovedOrator));
    await g.playCardFromHandAsync(1, 0);
    expect(ids(g.state.player1.groundArena)).toEqual([Cards.units.sec.belovedOrator, "SEC_T01"]);
  });
});
