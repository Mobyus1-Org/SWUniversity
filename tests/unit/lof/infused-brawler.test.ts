import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, setForce, upgradeIds, decline } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("LOF_156 Infused Brawler", () => {
  it("may use the Force for 2 Experience", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.lof.infusedBrawler)); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.token.experience, Cards.upgrades.token.experience]);
  });
  it("defeats one Experience token when it completes an attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.infusedBrawler).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.token.experience, 1), GameStateBuilder.Upgrade(Cards.upgrades.token.experience, 1)]));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(4);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.token.experience]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, "LOF_156"));
    setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
