import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, XP, SHIELD, MARINE, CSF } = F;

// LAW_069 The Ghost — Home of the Spectres: 4/4 Space, cost 6 (Command, Cunning, Heroism).
// "When Played: You may give an Experience token and a Shield token to a unit. If you control a Vigilance or
//  Aggression unit, you may give an Experience token and a Shield token to each of up to 2 units instead."
const GHOST = Cards.units.law.theGhostHomeOfTheSpectres;
const DSS = Cards.units.sor.deathStarStormtrooper; // Aggression

describe("LAW_069 The Ghost (Home of the Spectres)", () => {
  it("one unit gets BOTH an Experience token and a Shield token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("without a Vigilance/Aggression unit, only ONE unit is offered (no second pick)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)).toBeNull();
    expect(count(g.state.player2.groundArena[0], XP)).toBe(0);
  });

  it("with a Vigilance unit: up to TWO units (a second, different one is offered)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]); // CSF
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).not.toContain(g.state.player1.groundArena[0].playId); // not the same unit twice
    await pick(g, [g.state.player1.groundArena[1].playId]);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
    expect(count(g.state.player1.groundArena[1], SHIELD)).toBe(1);
    expect(count(g.state.player1.groundArena[1], XP)).toBe(1);
  });

  it("with an Aggression unit: up to two as well", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, DSS).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)?.type).toBe("Option"); // the "second unit?" offer
  });

  it("with two units available, the second pick can be declined (up to 2)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseNoAsync(1);
    expect(count(g.state.player1.groundArena[1], XP)).toBe(0);
  });

  it("declining the whole ability gives nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(0);
  });

  it("control: a Vigilance unit on the OPPONENT's side doesn't unlock the second unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, GHOST).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)).toBeNull();
  });
});
