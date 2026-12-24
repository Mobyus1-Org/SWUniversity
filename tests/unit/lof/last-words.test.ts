import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const XP = Cards.upgrades.token.experience;

describe("LOF_263 Last Words", () => {
  it("gives 2 Experience if a friendly unit was defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.events.lof.lastWords));
    g.state.roundState.cardsLeftPlayThisPhase.push({ playId: "gone", cardId: MARINE, fromPlayer: 1, reason: "defeated" });
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP, XP]);
  });
  it("does nothing otherwise", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.events.lof.lastWords));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
