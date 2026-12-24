import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, decline } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_176 Sebulba's Podracer", () => {
  it("may ready once a round when you discard from your deck", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, 'LAW_176', false).WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 1, [GameStateBuilder.Upgrade('LAW_225', 1)]).WithCardInDeckForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    await yes(g, 1);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LAW_176", false).WithGroundUnitForPlayer(1, "SOR_095").WithUpgradesOnGroundUnitForPlayer(1, 1, [GameStateBuilder.Upgrade("LAW_225", 1)]).WithCardInDeckForPlayer(1, "SOR_095"));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    await decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
