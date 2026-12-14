import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, SHIELD } = F;
const PEACE = Cards.events.ic27.momentOfPeace;

// IC27_054 Moment of Peace (reprint of SOR_073): "Give a Shield token to a unit." Either side.
describe("IC27_054 Moment of Peace", () => {
  it("gives a Shield token to a friendly unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PEACE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(F.count(g.state.player1.groundArena[1], SHIELD)).toBe(1);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(0); // only the chosen unit
  });

  it("may target an enemy unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PEACE).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(F.count(g.state.player2.groundArena[0], SHIELD)).toBe(1);
  });
});
