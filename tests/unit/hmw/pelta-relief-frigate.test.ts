import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// HMW_091 Pelta Relief Frigate (Unit, cost 5, 5/4 Space, Vigilance)
//   "When Played: Heal 2 damage from a friendly base and 2 damage from a friendly unit."

const PELTA = Cards.units.hmw.peltaReliefFrigate;
const MARINE = Cards.units.sor.battlefieldMarine;

describe("HMW_091 Pelta Relief Frigate", () => {
  it("heals 2 from your base and 2 from the chosen friendly unit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().MyBase(Cards.bases.common.blue30HP, 6).WithCardInHandForPlayer(1, PELTA).WithGroundUnitForPlayer(1, MARINE, true, 3).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player1.groundArena[0].playId);

    expect(g.state.player1.base.damage).toBe(4);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });

  it("offers only FRIENDLY units, itself included", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PELTA).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE, true, 2).Build());

    await g.playCardFromHandAsync(1, 0);

    const offered = prompt(g)?.fromPlayIds ?? [];
    expect(offered).toHaveLength(2);
    expect(offered).not.toContain(g.state.player2.groundArena[0].playId);
  });

  it("heals only what is there: a base on 1 damage goes to 0, never below", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().MyBase(Cards.bases.common.blue30HP, 1).WithCardInHandForPlayer(1, PELTA).WithGroundUnitForPlayer(1, MARINE, true, 1).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);

    expect(g.state.player1.base.damage).toBe(0);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });

  it("does not heal the enemy base", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().TheirBase(Cards.bases.common.green30HP, 5).WithCardInHandForPlayer(1, PELTA).Build());

    await g.playCardFromHandAsync(1, 0);
    if (prompt(g)?.type === "Target") await pick(g, 1, prompt(g)!.fromPlayIds![0]);

    expect(g.state.player2.base.damage).toBe(5);
  });
});
