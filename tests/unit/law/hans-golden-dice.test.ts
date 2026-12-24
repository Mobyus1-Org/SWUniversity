import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_225 Han's Golden Dice", () => {
  it("creates a Credit when the discarded card has an odd cost", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade('LAW_225', 1)]).WithCardInDeckForPlayer(1, 'SOR_128'));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player1.deck).toHaveLength(0);
  });
  it("creates none for an even cost", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade('LAW_225', 1)]).WithCardInDeckForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });
});
