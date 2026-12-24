import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, ids, decline } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_039 Creditor's Claim", () => {
  it("grants: when defeated, may defeat a unit with 3 or less HP", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade('SEC_039', 1)]).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE));
    g.state.player1.groundArena[0].damage = 3;
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[1].playId);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095", true, 3).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SEC_039", 1)]).WithGroundUnitForPlayer(2, "SOR_046").WithGroundUnitForPlayer(2, "SOR_095"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await decline(g);
    expect(g.state.player2.groundArena).toHaveLength(2);
  });
});
