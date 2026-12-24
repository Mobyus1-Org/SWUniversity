import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, no } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_236 Bix Caleen", () => {
  it("may discard for a Credit when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.law.bixCaleen).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player1.hand).toHaveLength(0);
  });
  it("may do the same on attack, or skip", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.bixCaleen).WithCardInHandForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await no(g, 1);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
    expect(g.state.player2.base.damage).toBe(4);
  });
});
