import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, decline } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("LOF_163 Quinlan Vos", () => {
  it("may deal 2 to the enemy base with 6 or more power", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.quinlanVos).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.token.experience, 1), GameStateBuilder.Upgrade(Cards.upgrades.token.experience, 1)]));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(g.state.player2.base.damage).toBe(8);
  });
  it("offers nothing below 6 power", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.quinlanVos));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(4);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_163").WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SOR_T01", 1), GameStateBuilder.Upgrade("SOR_T01", 1)]));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player2.base.damage).toBe(6);
  });
});
