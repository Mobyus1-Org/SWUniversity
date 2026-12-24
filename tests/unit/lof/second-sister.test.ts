import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_184 Second Sister", () => {
  it("may discard 2 to ready a resource per Force card", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.secondSister).WithCardInDeckForPlayer(1, 'LOF_146').WithCardInDeckForPlayer(1, MARINE));
    g.state.player1.resources.forEach(r => (r.ready = false));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(1);
    expect(g.state.player1.deck).toHaveLength(0);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_184").WithCardInDeckForPlayer(1, "LOF_146").WithCardInDeckForPlayer(1, "SOR_095"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.deck).toHaveLength(2);
  });
});
