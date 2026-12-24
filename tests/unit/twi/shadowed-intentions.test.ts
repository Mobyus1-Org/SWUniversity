import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, prompt } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_220 Shadowed Intentions", () => {
  it("blocks enemy defeat", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, BIG).WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade('TWI_220', 2)]).WithCardInHandForPlayer(1, 'LOF_077'));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
    expect(g.state.player2.groundArena).toHaveLength(2);
  });
});
