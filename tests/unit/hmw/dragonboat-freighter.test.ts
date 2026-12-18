import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, upgradeIds } from "../priority-fixtures";

// HMW_231 Dragonboat Freighter (Unit, cost 6, 5/5 Space, Cunning)
//   "When Played: You may give a Weakness token to a unit. If it's a <uq> unit, exhaust it."

const BOAT = Cards.units.hmw.dragonboatFreighter;
const WEAKNESS = Cards.units.token.weakness;
const UNIQUE = Cards.units.hmw.chewbaccaResourcefulWookiee;  // unique 0/5
const MARINE = Cards.units.sor.battlefieldMarine;            // not unique

describe("HMW_231 Dragonboat Freighter", () => {
  it("accepting on a UNIQUE unit: Weakness token and exhausted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOAT).WithGroundUnitForPlayer(2, UNIQUE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(upgradeIds(g.state.player2.groundArena[0])).toEqual([WEAKNESS]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("on a non-unique unit: Weakness token only, still ready", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOAT).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(upgradeIds(g.state.player2.groundArena[0])).toEqual([WEAKNESS]);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("any unit qualifies — a friendly one too", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOAT).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);
    expect(prompt(g)?.fromPlayIds).toContain(g.state.player1.groundArena[0].playId);
  });

  it("a lethal Weakness token defeats the unit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOAT).WithGroundUnitForPlayer(2, MARINE, true, 2).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("declining gives nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOAT).WithGroundUnitForPlayer(2, UNIQUE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(upgradeIds(g.state.player2.groundArena[0])).toEqual([]);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
