import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, ids, upgradeIds } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const XP = Cards.upgrades.token.experience;

describe("SEC_035 Darth Sion", () => {
  it("gets an Experience token per enemy unit defeated this phase", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.sec.darthSion));
    g.state.roundState.cardsLeftPlayThisPhase.push({ playId: "x", cardId: "SOR_095", fromPlayer: 2, reason: "defeated" });
    await g.playCardFromHandAsync(1, 0);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
  it("returns to hand when defeated with 7 or more power", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.darthSion, true, 6).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(XP, 1)]).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(XP, 1)]).WithGroundUnitForPlayer(2, BIG));
    g.state.player1.groundArena[0].upgrades.push({ ...g.state.player1.groundArena[0].upgrades[0], playId: "xp2" });
    g.state.player1.groundArena[0].damage = 8;
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player1.hand)).toEqual([Cards.units.sec.darthSion]);
  });
});
