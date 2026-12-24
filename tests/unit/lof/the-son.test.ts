import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper

describe("LOF_237 The Son", () => {
  const build = (force: boolean) => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.theSon).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, MARINE));
    g.state.player1.supplemental.forceToken = force;
    return g;
  };
  it("gives each friendly unit, himself included, +2/+0 while the Force is with you", () => {
    const g = build(true);
    expect(power(g.state.player1.groundArena[0])).toBe(8);
    expect(power(g.state.player1.groundArena[1])).toBe(5);
    expect(power(g.state.player2.groundArena[0])).toBe(3);
  });
  it("does nothing without the Force", () => {
    expect(power(build(false).state.player1.groundArena[1])).toBe(3);
  });
});
