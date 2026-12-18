import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// JTL_195 Cat and Mouse (Event, cost 3, Cunning/Villainy)
//   "Exhaust an enemy unit. If you do, ready a friendly unit in the same arena with power equal to
//    or less than that enemy unit."

const CAT = Cards.events.jtl.catAndMouse;
const MARINE = Cards.units.sor.battlefieldMarine;     // 3 power, ground
const WAMPA = Cards.units.sor.wampa;                  // 4 power, ground
const CSF = Cards.units.sor.consularSecurityForce;    // 3 power, ground
const XWING = Cards.units.sor.allianceXWing;          // 2 power, space

const setup = () => board().WithCardInHandForPlayer(1, CAT)
  .WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(1, WAMPA, false).WithSpaceUnitForPlayer(1, XWING, false)
  .WithGroundUnitForPlayer(2, CSF);

describe("JTL_195 Cat and Mouse", () => {
  it("exhausts the enemy unit, then readies a friendly unit in its arena with power ≤ it", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]); // enemy units only
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    // 3 power: the Marine (3) qualifies; the Wampa (4) is too strong; the X-Wing is in the other arena.
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    await pick(g, 1, g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId);

    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.ready).toBe(true);
    expect(g.state.player1.groundArena.find(u => u.cardId === WAMPA)!.ready).toBe(false);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });

  it("a space enemy lets you ready a space friend (same arena), power 2 or less", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CAT).WithGroundUnitForPlayer(1, MARINE, false).WithSpaceUnitForPlayer(1, XWING, false).WithSpaceUnitForPlayer(2, XWING).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.spaceArena[0].playId);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.spaceArena[0].playId]);
  });

  it("if the enemy unit was already exhausted nothing is exhausted, so nothing is readied", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CAT).WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(2, CSF, false).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("with no friendly unit able to be readied the exhaust still happens", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CAT).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(prompt(g)).toBeUndefined();
  });
});
