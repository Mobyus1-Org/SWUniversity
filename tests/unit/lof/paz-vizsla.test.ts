import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";

describe("LOF_153 Paz Vizsla", () => {
  it("gets +2/+0 for each damage on him", () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.pazVizsla, true, 2));
    expect(power(g.state.player1.groundArena[0])).toBe(8); // 3 + 4, plus the Krennic leader on damaged units
  });
  it("is printed power undamaged", () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.pazVizsla));
    expect(power(g.state.player1.groundArena[0])).toBe(3);
  });
});
