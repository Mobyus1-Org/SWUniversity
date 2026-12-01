import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE, CSF, XWING } = F;

// LAW_085 You Hold This — Event, cost 1. "Choose a friendly non-leader unit. An opponent takes control of
// it. If they do, deal 4 damage to another unit in the same arena."
const HOLD = Cards.events.law.youHoldThis;
const offered = (g: ReturnType<typeof load>) => (prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];

describe("LAW_085 You Hold This", () => {
  it("the opponent takes control of the chosen unit, then 4 damage goes to another unit in its arena", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HOLD).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena.some(u => u.cardId === MARINE && u.controller === 2)).toBe(true);
    await pick(g, [g.state.player2.groundArena.find(u => u.cardId === CSF)!.playId]);
    expect(g.state.player2.groundArena.find(u => u.cardId === CSF)!.damage).toBe(4);
  });

  it("the unit stays OWNED by its original owner", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HOLD).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player2.groundArena.find(u => u.cardId === MARINE)!.owner).toBe(1);
  });

  it("the damage target may be one of YOUR OWN units, and must be in the SAME arena (space unit excluded)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HOLD).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF)
      .WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(offered(g)).toEqual([g.state.player1.groundArena[0].playId]); // my CSF; the X-Wing is in the other arena
  });

  it("with no other unit in that arena there is no damage prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HOLD).WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)).toBeNull();
  });

  it("leader units are not legal first targets", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HOLD).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    expect(offered(g)).toEqual([g.state.player1.groundArena[0].playId]);
  });

  it("with no friendly non-leader unit, nothing happens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HOLD).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});
