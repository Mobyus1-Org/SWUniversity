import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";


describe("LAW_248 Windfall", () => {
  it("creates 3 Credits", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.law.windfall));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.supplemental.creditTokens).toBe(3);
  });
});
