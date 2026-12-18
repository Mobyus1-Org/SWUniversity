import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, ids } from "../priority-fixtures";

// HMW_218 New Tactics (Event, cost 5, Cunning/Heroism)
//   "Choose a non-leader unit. Its owner puts it on the top or bottom of their deck. (It isn't defeated.)"

const TACTICS = Cards.events.hmw.newTactics;
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;
const XWING = Cards.units.sor.allianceXWing;
const BEAST = Cards.units.token.beast;

describe("HMW_218 New Tactics", () => {
  it("the OWNER chooses top: the unit leaves play and is the next card they draw (the end of the deck array)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TACTICS).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(2, WAMPA).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.type).toBe("Option");
    await g.dispatchAsync(2, "choose-option", { option: "top" });

    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(ids(g.state.player2.deck)).toEqual([WAMPA, MARINE]);
  });

  it("bottom: the unit goes under the deck (the start of the array)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TACTICS).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(2, WAMPA).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await g.dispatchAsync(2, "choose-option", { option: "bottom" });

    expect(ids(g.state.player2.deck)).toEqual([MARINE, WAMPA]);
  });

  it("works on your own unit, and you (its owner) pick the position", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TACTICS).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.dispatchAsync(1, "choose-option", { option: "bottom" });

    expect(ids(g.state.player1.deck)).toEqual([MARINE]);
  });

  it("it is not defeated: no discard-pile entry and no When Defeated", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TACTICS).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await g.dispatchAsync(2, "choose-option", { option: "top" });

    expect(g.state.player2.discard).toHaveLength(0);
  });

  it("a token unit ceases to exist instead (no card goes to the deck)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TACTICS).WithGroundUnitForPlayer(2, BEAST).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await g.dispatchAsync(2, "choose-option", { option: "top" });

    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.deck).toHaveLength(0);
  });

  it("works on a space unit too", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TACTICS).WithSpaceUnitForPlayer(2, XWING).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.spaceArena[0].playId);
    await g.dispatchAsync(2, "choose-option", { option: "top" });

    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(ids(g.state.player2.deck)).toEqual([XWING]);
  });
});
