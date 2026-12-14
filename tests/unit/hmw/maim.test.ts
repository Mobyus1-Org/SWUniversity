import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const MAIM = Cards.events.hmw.maim;

// HMW_207 Maim: "Deal 1 damage to a unit and exhaust it."
describe("HMW_207 Maim", () => {
  it("deals 1 damage to an enemy unit and exhausts it", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, MAIM).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("'a unit' — a friendly unit is a legal target too", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, MAIM).Build());
    await F.playFromHand(g);
    const offered = (F.prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(offered).toHaveLength(2);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    // control: the enemy unit was never touched
    expect(g.state.player2.groundArena[0].damage).toBe(0);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("a unit the damage defeats is simply defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE, true, 2).WithCardInHandForPlayer(1, MAIM).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.discard.map(c => c.cardId)).toContain(MARINE);
  });

  it("a Shield absorbs the damage but the unit is still exhausted", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithUpgradesOnGroundUnitForPlayer(2, 0, [F.up(F.SHIELD, 2)]).WithCardInHandForPlayer(1, MAIM).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
    expect(F.count(g.state.player2.groundArena[0], F.SHIELD)).toBe(0);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("works on a space unit", async () => {
    const g = load(board().WithSpaceUnitForPlayer(2, F.XWING).WithCardInHandForPlayer(1, MAIM).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(g.state.player2.spaceArena[0].damage).toBe(1);
    expect(g.state.player2.spaceArena[0].ready).toBe(false);
  });
});
