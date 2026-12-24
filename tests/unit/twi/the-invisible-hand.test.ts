import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick } from "../priority-fixtures";


describe("TWI_234 The Invisible Hand", () => {
  it("creates 4 Battle Droids when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.twi.theInvisibleHand));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena).toHaveLength(4);
  });
  it("exhausts Separatists to damage the defending base", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.twi.theInvisibleHand).WithGroundUnitForPlayer(1, 'TWI_083').WithGroundUnitForPlayer(1, 'TWI_083'));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player1.groundArena[1].playId);
    expect(g.state.player2.base.damage).toBe(6);
  });
});
