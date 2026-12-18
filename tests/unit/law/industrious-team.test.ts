import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, ids } from "../priority-fixtures";

// LAW_124 Industrious Team (Unit, cost 8, 4/7 Ground, Vigilance)
//   "When Played: You may defeat a non-leader unit with 4 or less remaining HP."

const TEAM = Cards.units.law.industriousTeam;
const MARINE = Cards.units.sor.battlefieldMarine;     // 3/3
const CSF = Cards.units.sor.consularSecurityForce;    // 3/7

describe("LAW_124 Industrious Team", () => {
  it("may defeat a non-leader unit with 4 or less REMAINING HP — damage counts, either side", async () => {
    const g = new GameTestAdapter();
    // CSF has 7 HP but 3 damage: 4 remaining — a legal target. A fresh CSF (7 remaining) is not.
    g.loadNewState(board().WithCardInHandForPlayer(1, TEAM).WithGroundUnitForPlayer(2, CSF, true, 3).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena).toHaveLength(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0); // the healthy CSF survived
  });

  it("can defeat a friendly unit too", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TEAM).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId);

    expect(ids(g.state.player1.groundArena)).toEqual([TEAM]);
  });

  it("the Team itself (4/7) is not a legal target", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TEAM).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);

    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("declining defeats nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TEAM).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("with no unit at 4 or less remaining HP there is no offer", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TEAM).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
