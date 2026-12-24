import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";


describe("LAW_235 Lady Proxima", () => {
  it("exhausts to create a Credit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.ladyProxima));
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.law.ladyProxima, playId: g.state.player1.groundArena[0].playId });
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
