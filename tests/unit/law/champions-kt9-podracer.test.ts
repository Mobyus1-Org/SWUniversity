import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";


describe("LAW_232 Champion's KT9 Podracer", () => {
  it("creates a Credit when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.law.championsKt9Podracer));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
  });
});
