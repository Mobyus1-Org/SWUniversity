import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, ids } from "../priority-fixtures";

// LAW_103 Display Piece (Event, cost 4, Vigilance/Villainy)
//   "Defeat an enemy non-leader unit. Its controller resources it from its owner's discard pile."

const PIECE = Cards.events.law.displayPiece;
const MARINE = Cards.units.sor.battlefieldMarine;
const BEAST = Cards.units.token.beast;

describe("LAW_103 Display Piece", () => {
  it("defeats the enemy unit, and ITS CONTROLLER (the opponent) resources it from the discard, exhausted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PIECE).WithGroundUnitForPlayer(2, MARINE).Build());
    const resourcesBefore = g.state.player2.resources.length;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.resources).toHaveLength(resourcesBefore + 1);
    const added = g.state.player2.resources[g.state.player2.resources.length - 1];
    expect(added.cardId).toBe(MARINE);
    expect(added.ready).toBe(false);
    expect(ids(g.state.player2.discard)).not.toContain(MARINE); // taken back out of the discard pile
  });

  it("only ENEMY non-leader units are offered", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PIECE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("a token unit is defeated and simply ceases to exist — nothing to resource", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PIECE).WithGroundUnitForPlayer(2, BEAST).Build());
    const resourcesBefore = g.state.player2.resources.length;

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.resources).toHaveLength(resourcesBefore);
  });

  it("with no enemy non-leader unit there is nothing to do", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PIECE).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
