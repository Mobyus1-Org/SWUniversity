import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes } from "../priority-fixtures";


describe("SEC_150 Valiant Commando", () => {
  it("may defeat itself to deal 3 more to the base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.valiantCommando));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(g.state.player2.base.damage).toBe(6);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
