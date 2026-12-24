import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_052 Diplomatic Immunity", () => {
  it("may disclose to give the attacker -2/-0", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade('SEC_052', 2)]).WithCardInHandForPlayer(2, BIG).WithCardInHandForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 2);
    await g.chooseCardFromHandAsync(2, 0);
    await g.chooseCardFromHandAsync(2, 1);
    expect(g.state.player2.groundArena[0].damage).toBe(1); // Marine's 3 power, less 2
  });
});
