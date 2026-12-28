import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_261 Inspiring Senator", () => {
  it("makes your next Official unit cost 1 less once defeated", async () => {
    const spent = async (died: boolean) => {
      const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.inspiringSenator, true, 2).WithGroundUnitForPlayer(2, BIG)
        .WithCardInHandForPlayer(1, Cards.units.sec.belovedOrator));
      if (died) await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
      else await attack(g, 1, g.state.player1.groundArena[0].playId, "base"); // acts, and the Senator lives
      await g.dispatchAsync(2, "pass-action", {}); // one pass: the action phase goes on
      await g.playCardFromHandAsync(1, 0);
      return g.state.player1.resources.filter(r => !r.ready).length;
    };
    expect(await spent(true)).toBe((await spent(false)) - 1);
  });
});
