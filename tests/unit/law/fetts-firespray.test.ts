import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";


describe("LAW_252 Fett's Firespray", () => {
  it("creates a Credit when its attack defeats the defender", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.law.fettsFirespray).WithSpaceUnitForPlayer(2, Cards.units.sor.allianceXWing));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
  });
  it("creates nothing for a base attack", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.law.fettsFirespray));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });
});
