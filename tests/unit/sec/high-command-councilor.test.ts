import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";


describe("SEC_249 High Command Councilor", () => {
  it("gains Raid 2 with another Official", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.highCommandCouncilor).WithGroundUnitForPlayer(1, Cards.units.sec.belovedOrator));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(3);
  });
  it("has none alone", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.highCommandCouncilor));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(1);
  });
});
