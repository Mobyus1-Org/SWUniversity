import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_051 Jedi Holocron", () => {
  it("attaches only to a Force unit and grants a healing On Attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.ezraBridger).WithGroundUnitForPlayer(1, MARINE, true, 2).WithCardInHandForPlayer(1, Cards.upgrades.lof.jediHolocron));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.dispatchAsync(2, "pass-action", {});
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena[1].damage).toBe(0);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_046").WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("LOF_051", 1)]).WithGroundUnitForPlayer(1, "SOR_095", true, 2));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.groundArena[1].damage).toBe(2);
  });
});
