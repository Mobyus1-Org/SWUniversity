import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes } from "../priority-fixtures";


describe("TWI_179 Soulless One", () => {
  it("may exhaust a friendly Droid for +2/+0", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.twi.soullessOne).WithGroundUnitForPlayer(1, 'TWI_083'));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(3);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
