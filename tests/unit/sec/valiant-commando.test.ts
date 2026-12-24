import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, decline } from "../priority-fixtures";


describe("SEC_150 Valiant Commando", () => {
  it("may defeat itself to deal 3 more to the base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.valiantCommando));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(g.state.player2.base.damage).toBe(6);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SEC_150"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
    expect(g.state.player2.base.damage).toBe(3);
  });
});
