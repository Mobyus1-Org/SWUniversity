import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_102 Renowned Dignitaries", () => {
  it("heals 2 per friendly Official unit", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10).WithGroundUnitForPlayer(1, Cards.units.sec.belovedOrator).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.sec.renownedDignitaries));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage).toBe(6);
  });
});
