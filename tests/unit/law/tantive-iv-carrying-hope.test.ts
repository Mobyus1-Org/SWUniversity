import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_109 Tantive IV", () => {
  it("heals 4 if a friendly unit was defeated this phase", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10).WithCardInHandForPlayer(1, Cards.units.law.tantiveIv));
    g.state.roundState.cardsLeftPlayThisPhase.push({ playId: "gone", cardId: MARINE, fromPlayer: 1, reason: "defeated" });
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage).toBe(6);
  });
  it("heals nothing otherwise", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10).WithCardInHandForPlayer(1, Cards.units.law.tantiveIv));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage).toBe(10);
  });
  it("has Restore 2", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10).WithSpaceUnitForPlayer(1, Cards.units.law.tantiveIv));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(8);
  });
});
