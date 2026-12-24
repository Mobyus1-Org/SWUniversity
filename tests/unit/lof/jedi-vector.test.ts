import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper

describe("LOF_244 Jedi Vector", () => {
  it("is 1 power alone", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.jediVector));
    expect(power(g.state.player1.spaceArena[0])).toBe(1);
  });
  it("gets +1 for another Jedi and +1 for a Lightsaber upgrade you control", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.jediVector)
      .WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SOR_054", 1)]));
    expect(power(g.state.player1.spaceArena[0])).toBe(3);
  });
  it("does not count a second Jedi Vector's own self, but does count another one", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.jediVector)
      .WithSpaceUnitForPlayer(1, Cards.units.lof.jediVector));
    expect(power(g.state.player1.spaceArena[0])).toBe(2);
  });
  it("ignores an opponent's Lightsaber", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.jediVector)
      .WithGroundUnitForPlayer(2, MARINE).WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade("SOR_054", 2)]));
    expect(power(g.state.player1.spaceArena[0])).toBe(1);
  });
});
