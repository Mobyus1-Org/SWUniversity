import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper

describe("SEC_151 Kazuda Xiono", () => {
  it("gets +2/+0 while you control fewer resources than an opponent", () => {
    const g = load(board().FillResourcesForPlayer(2, MARINE, 2).WithGroundUnitForPlayer(1, Cards.units.sec.kazudaXiono));
    expect(power(g.state.player1.groundArena[0])).toBe(4);
  });
  it("gets nothing with equal resources", () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.kazudaXiono));
    expect(power(g.state.player1.groundArena[0])).toBe(2);
  });
  it("has Raid 2", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.kazudaXiono));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(4);
  });
});
