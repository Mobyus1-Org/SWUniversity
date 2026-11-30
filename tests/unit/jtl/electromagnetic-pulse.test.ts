import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE, XWING } = F;

// JTL_230 Electromagnetic Pulse — Event, cost 1. "Deal 2 damage to a Droid or Vehicle unit and exhaust it."
const EMP = Cards.events.jtl.electromagneticPulse;
const DROID = Cards.units.token.battleDroid; // Droid

describe("JTL_230 Electromagnetic Pulse", () => {
  it("deals 2 damage to a Vehicle and exhausts it", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EMP).WithSpaceUnitForPlayer(2, Cards.units.jtl.jediLightCruiser).Build());
    g.state.player2.spaceArena[0].ready = true;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(g.state.player2.spaceArena[0].damage).toBe(2);
    expect(g.state.player2.spaceArena[0].ready).toBe(false);
  });

  it("works on a Droid as well", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EMP).WithGroundUnitForPlayer(2, DROID).Build());
    g.state.player2.groundArena[0].ready = true;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    // Battle Droid token is 1/1: 2 damage defeats it outright.
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("may target a friendly Vehicle too", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EMP).WithSpaceUnitForPlayer(1, Cards.units.jtl.jediLightCruiser).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId]);
    expect(g.state.player1.spaceArena[0].damage).toBe(2);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });

  it("only Droid/Vehicle units are offered — a plain Rebel Trooper is not", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EMP).WithGroundUnitForPlayer(2, MARINE).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player2.spaceArena[0].playId]);
  });

  it("control: with no Droid or Vehicle in play nothing is offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EMP).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});
