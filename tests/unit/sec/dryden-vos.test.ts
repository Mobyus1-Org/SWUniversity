import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, no } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("SEC_137 Dryden Vos", () => {
  const build = () => load(board().WithGroundUnitForPlayer(1, Cards.units.sec.drydenVos)
    .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE));
  it("may double his power, and then does not ready next regroup", async () => {
    const g = build();
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(g.state.player2.base.damage).toBe(4);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(1, "pass-resource", {});
    await g.dispatchAsync(2, "pass-resource", {});
    expect(g.state.gamePhase).toBe("ActionPhase");
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
  it("may decline and readies normally", async () => {
    const g = build();
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await no(g, 1);
    expect(g.state.player2.base.damage).toBe(2);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(1, "pass-resource", {});
    await g.dispatchAsync(2, "pass-resource", {});
    expect(g.state.gamePhase).toBe("ActionPhase");
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
