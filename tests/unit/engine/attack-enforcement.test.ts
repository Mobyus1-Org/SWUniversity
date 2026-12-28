import { describe, expect, it } from "vitest";
import { board, load, pick, prompt } from "../priority-fixtures";
import { Cards } from "../../card-helpers";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine;

describe("attack enforcement", () => {
  it("refuses a base attack past a Sentinel", async () => {
    const g = load(board()
      .WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, Cards.units.sor.cloudCityWingGuard));
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player2.base.damage).toBe(0);
  });

  it("refuses to start an attack with nothing to attack", async () => {
    const g = load(board()
      .WithGroundUnitForPlayer(1, MARINE)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.entrenched, 1)]));
    await g.attackWithGroundUnitAsync(1, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.lastDispatchResponse?.invalidReason).toBe("Battlefield Marine has nothing it can attack.");
    expect(prompt(g)).toBeUndefined();
  });

  it("skips an ability's attack when the unit has nothing to attack", async () => {
    // Snapshot Reflexes: "When Played: You may attack with attached unit."
    const g = load(board()
      .WithCardInHandForPlayer(1, Cards.upgrades.sor.snapshotReflexes)
      .WithGroundUnitForPlayer(1, MARINE)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.entrenched, 1)]));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(2);
    if (prompt(g)?.type === "Option") await g.chooseYesAsync(1);
    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
  });
});
