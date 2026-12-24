import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_239 Execute Order 66", () => {
  it("deals 6 to each Jedi and replaces the fallen with Clone Troopers", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.vernestraRwoh).WithGroundUnitForPlayer(2, Cards.units.ts26.yoda).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.executeOrder66));
    await g.playCardFromHandAsync(1, 0);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T02"]);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG, "TWI_T02", "TWI_T02"]); // one from the Order, one from Yoda's When Defeated
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});
