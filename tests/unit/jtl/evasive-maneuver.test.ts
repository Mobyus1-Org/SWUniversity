import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XWING } = F;
const EVASIVE = Cards.events.jtl.evasiveManeuver;

// JTL_262 Evasive Maneuver (Event, cost 2, no aspect): "Exhaust a unit." Either side, either arena.
describe("JTL_262 Evasive Maneuver", () => {
  it("exhausts an enemy unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EVASIVE).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("can exhaust a space unit or a friendly unit, and only the chosen one", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EVASIVE)
      .WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.spaceArena[0].playId]);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
    expect(g.state.player1.groundArena[0].ready).toBe(true); // control
  });
});
