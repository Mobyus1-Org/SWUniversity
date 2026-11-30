import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const CHILD = Cards.units.hmw.childOfDathomir;

// HMW_129 Child of Dathomir — Command, cost 1, 1/2 Ground.
//   "While you control 3 or more units (including this one), this unit gets +2/+0."
const power = (g: ReturnType<typeof load>) => F.power(g.state.player1.groundArena.find(u => u.cardId === CHILD)!);

describe("HMW_129 Child of Dathomir", () => {
  it("alone it is a 1-power unit", () => {
    expect(power(load(board().WithGroundUnitForPlayer(1, CHILD).Build()))).toBe(1);
  });

  it("two units (itself + one) is not enough", () => {
    expect(power(load(board().WithGroundUnitForPlayer(1, CHILD).WithGroundUnitForPlayer(1, MARINE).Build()))).toBe(1);
  });

  it("three units INCLUDING itself gives +2/+0", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHILD).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());
    expect(power(g)).toBe(3);
    expect(F.hp(g.state.player1.groundArena[0])).toBe(2); // power only
  });

  it("space units count toward the three", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHILD).WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(1, F.XWING).Build());
    expect(power(g)).toBe(3);
  });

  it("enemy units do not count", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHILD).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(power(g)).toBe(1);
  });

  it("drops back to 1 when a unit leaves", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHILD).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());
    expect(power(g)).toBe(3);
    g.state.player1.groundArena.pop();
    expect(power(g)).toBe(1);
  });
});
