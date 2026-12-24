import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, decline } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LOF_248 Jocasta Nu", () => {
  it("may move a friendly upgrade to another friendly unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade('SOR_054', 1)]).WithCardInHandForPlayer(1, Cards.units.lof.jocastaNu));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].upgrades[0].playId);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect([g.state.player1.groundArena[0].upgrades.length, g.state.player1.groundArena[1].upgrades.length]).toEqual([0, 1]);
  });
  it("may move it onto an enemy unit too", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sor.battlefieldMarine).WithGroundUnitForPlayer(2, Cards.units.sor.consularSecurityForce)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SOR_054", 1)]).WithCardInHandForPlayer(1, Cards.units.lof.jocastaNu));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].upgrades[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].upgrades.map(u => u.cardId)).toEqual(["SOR_054"]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithGroundUnitForPlayer(1, "SOR_046").WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SOR_054", 1)]).WithCardInHandForPlayer(1, "LOF_248"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect([g.state.player1.groundArena[0].upgrades.length, g.state.player1.groundArena[1].upgrades.length]).toEqual([1, 0]);
  });
});
