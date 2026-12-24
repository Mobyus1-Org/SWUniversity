import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

describe("LOF_193 Youngling Padawan", () => {
  it("creates your Force token when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.lof.younglingPadawan));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
