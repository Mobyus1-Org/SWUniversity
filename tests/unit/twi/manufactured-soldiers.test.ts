import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";


describe("TWI_102 Manufactured Soldiers", () => {
  it("may create 2 Clone Troopers", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.manufacturedSoldiers));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "clones");
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T02", "TWI_T02"]);
  });
  it("or 3 Battle Droids", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.manufacturedSoldiers));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "droids");
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T01", "TWI_T01", "TWI_T01"]);
  });
});
