import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("TWI_197 Republic Attack Pod", () => {
  it("costs 1 less with 3 or more units", async () => {
    const spent = async (units: number) => {
      let b = board().WithCardInHandForPlayer(1, Cards.units.twi.republicAttackPod);
      for (let i = 0; i < units; i++) b = b.WithGroundUnitForPlayer(1, MARINE);
      const g = load(b);
      await g.playCardFromHandAsync(1, 0);
      return g.state.player1.resources.filter(r => !r.ready).length;
    };
    expect(await spent(3)).toBe((await spent(2)) - 1);
  });
});
