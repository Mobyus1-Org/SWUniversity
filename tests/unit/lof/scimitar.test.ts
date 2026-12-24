import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";

describe("LOF_233 Scimitar", () => {
  it("gets +3/+0 only while damaged", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.scimitar, true, 1)
      .WithSpaceUnitForPlayer(2, Cards.units.lof.scimitar));
    expect(power(g.state.player1.spaceArena[0])).toBe(7); // 3 + 3, plus the Krennic leader on damaged units
    expect(power(g.state.player2.spaceArena[0])).toBe(3);
  });
});
