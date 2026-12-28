import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.sec.willrowHood;
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { UpgradeProtectedFromEnemies } from "@/server/engine/core-functions";

describe("SEC_061 Willrow Hood", () => {
  it("protects its only friendly upgrade from enemy abilities", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 1)]));
    const host = g.state.player1.groundArena[0];
    expect(UpgradeProtectedFromEnemies(host, host.upgrades[0])).toBe(true);
    host.upgrades.push({ ...host.upgrades[0], playId: "999" });
    expect(UpgradeProtectedFromEnemies(host, host.upgrades[0])).toBe(false);
  });
});
