import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";


describe("TWI_022 Droid Manufactory", () => {
  it("creates 2 Battle Droids when you deploy your leader", async () => {
    const g = load(board().MyBase(Cards.bases.twi.droidManufactory));
    await g.deployLeaderAsync(1);
    expect(g.state.player1.groundArena.filter(u => u.cardId === "TWI_T01")).toHaveLength(2);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
