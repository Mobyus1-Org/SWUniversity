import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, upgradeIds } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const SHIELD = Cards.upgrades.token.shield;
const XP = Cards.upgrades.token.experience;

describe("SEC_095 Theed Security", () => {
  it("gives a unit Experience if an opponent controls an upgrade", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(SHIELD, 2)]).WithCardInHandForPlayer(1, Cards.units.sec.theedSecurity));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
  it("offers nothing otherwise", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.sec.theedSecurity));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
