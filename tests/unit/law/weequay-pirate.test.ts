import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, upgradeIds, yes } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const XP = Cards.upgrades.token.experience;

describe("LAW_231 Weequay Pirate", () => {
  it("gets no Experience when resources were paid", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.law.weequayPirate));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
  });
  it("gets Experience when paid entirely with Credits", async () => {
    const g = load(board().WithCreditsForPlayer(1, 9).WithCardInHandForPlayer(1, Cards.units.law.weequayPirate));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1); // pay with Credits
    await g.chooseOptionAsync(1, "4");
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
  it("has Saboteur", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.weequayPirate).WithGroundUnitForPlayer(2, Cards.units.sor.cellBlockGuard).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(2);
  });
});
