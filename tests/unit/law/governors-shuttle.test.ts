import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE, CSF } = F;

// LAW_099 Governor's Shuttle — 2/4 Space, cost 5. "When Played: Each player chooses a unit they control.
// Defeat those units."
const SHUTTLE = Cards.units.law.governorsShuttle;

describe("LAW_099 Governor's Shuttle", () => {
  it("each player chooses one of their own units, and both are defeated", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SHUTTLE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);                // P1 gives up their Marine
    await pick(g, [g.state.player2.groundArena[1].playId], 2);             // P2 gives up their Marine
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena.map(u => u.cardId)).toEqual([CSF]);
    expect(g.state.player1.spaceArena).toHaveLength(1);                    // the Shuttle itself survives
  });

  it("the Shuttle may be chosen as its controller's unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SHUTTLE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId]);
    await pick(g, [g.state.player2.groundArena[0].playId], 2);
    expect(g.state.player1.spaceArena).toHaveLength(0);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("the opponent's choice is offered only among THEIR units", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SHUTTLE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("with no opposing unit only the controller's choice is defeated", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SHUTTLE).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)).toBeNull();
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
