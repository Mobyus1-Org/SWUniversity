import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const INTERCEPTOR = Cards.units.ic27.obiWansInterceptor;
const REPUBLIC = Cards.units.hmw.outerRimGarrison; // Republic Clone Trooper, 6/6

// IC27_034 Obi-Wan's Interceptor — Nothing Too Fancy: 2/3 Space, Republic. "Other friendly Republic
// units get +0/+1."
describe("IC27_034 Obi-Wan's Interceptor", () => {
  it("another friendly Republic unit gets +0/+1 (HP only)", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, INTERCEPTOR).WithGroundUnitForPlayer(1, REPUBLIC).Build());
    expect(F.hp(g.state.player1.groundArena[0])).toBe(7);
    expect(F.power(g.state.player1.groundArena[0])).toBe(6);
  });

  it("not itself", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, INTERCEPTOR).Build());
    expect(F.hp(g.state.player1.spaceArena[0])).toBe(3);
  });

  it("non-Republic units get nothing", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, INTERCEPTOR).WithGroundUnitForPlayer(1, MARINE).Build());
    expect(F.hp(g.state.player1.groundArena[0])).toBe(3);
  });

  it("enemy Republic units get nothing", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, INTERCEPTOR).WithGroundUnitForPlayer(2, REPUBLIC).Build());
    expect(F.hp(g.state.player2.groundArena[0])).toBe(6);
  });
});
