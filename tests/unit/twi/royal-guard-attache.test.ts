import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";


describe("TWI_059 Royal Guard Attaché", () => {
  it("deals 2 damage to itself", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.twi.royalGuardAttache));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
  });
});
