import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_157 One Way Out", () => {
  it("attacks at +1/+0 with Overwhelm and blanks the defender", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, 'SOR_063', true, 1).WithCardInHandForPlayer(1, Cards.events.sec.oneWayOut));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.base.damage).toBe(1);
  });
});
