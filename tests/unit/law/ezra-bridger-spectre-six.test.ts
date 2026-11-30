import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, attackBase, CSF, MARINE } = F;

// LAW_035 Ezra Bridger — Spectre Six: 4/5 Ground, cost 4. "Raid 1. When Played: You may heal 2 damage
// from a unit. If you control a Aggression or Cunning unit, you may heal 4 damage from a unit instead."
const EZRA = Cards.units.law.ezraBridgerSpectreSix;
const DSS = Cards.units.sor.deathStarStormtrooper; // Aggression
const RACER = Cards.units.sor.swoopRacer;          // Cunning

describe("LAW_035 Ezra Bridger (Spectre Six)", () => {
  it("heals 2 damage from a unit by default", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(1, CSF).Build());
    g.state.player1.groundArena[0].damage = 5;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(3);
  });

  it("with an Aggression unit: heals 4 instead", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, DSS).Build());
    g.state.player1.groundArena[0].damage = 6;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
  });

  it("with a Cunning unit: heals 4 instead", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, RACER).Build());
    g.state.player1.groundArena[0].damage = 6;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
  });

  it("control: an Aggression unit on the OPPONENT's side does not upgrade the heal", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, DSS).Build());
    g.state.player1.groundArena[0].damage = 6;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(4);
  });

  it("may heal an enemy unit too (any unit)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].damage = 3;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("declining heals nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(1, CSF).Build());
    g.state.player1.groundArena[0].damage = 5;
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena[0].damage).toBe(5);
  });

  it("Raid 1: +1/+0 while attacking (4 + 1 = 5 to the base)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, EZRA).Build());
    await attackBase(g);
    expect(g.state.player2.base.damage).toBe(15);
  });

  it("control: nothing damaged → no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EZRA).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });
});
