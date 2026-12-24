import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_257 Restore Freedom", () => {
  it("discounts by the friendly Heroism icons", async () => {
    const spent = async (heroes: number) => {
      let b = board().WithCardInHandForPlayer(1, Cards.events.sec.restoreFreedom).WithCardInHandForPlayer(1, BIG);
      for (let i = 0; i < heroes; i++) b = b.WithGroundUnitForPlayer(1, MARINE);
      const g = load(b);
      await g.playCardFromHandAsync(1, 0);
      await g.chooseCardFromHandAsync(1, 0);
      return g.state.player1.resources.filter(r => !r.ready).length;
    };
    expect(await spent(2)).toBe((await spent(0)) - 2);
  });
});
