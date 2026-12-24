import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";


describe("SEC_240 Hutt Cartel Starfighter", () => {
  it("deals 2 damage to itself when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.sec.huttCartelStarfighter));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.spaceArena[0].damage).toBe(2);
  });
});
