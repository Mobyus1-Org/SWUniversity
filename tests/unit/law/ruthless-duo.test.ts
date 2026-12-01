import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE, CSF, XWING } = F;

// LAW_137 Ruthless Duo — 3/5 Ground, cost 4 (Villainy). "When Played: If you control another Villainy unit,
// you may deal 2 damage to a ground unit."
const DUO = Cards.units.law.ruthlessDuo;
const VILLAIN = Cards.units.sor.deathStarStormtrooper; // Villainy

describe("LAW_137 Ruthless Duo", () => {
  it("with another Villainy unit, may deal 2 damage to a ground unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DUO).WithGroundUnitForPlayer(1, VILLAIN).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("declining deals nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DUO).WithGroundUnitForPlayer(1, VILLAIN).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("control: she is Villainy herself but 'another' is required — alone, no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DUO).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("control: a Villainy unit on the OPPONENT's side doesn't count", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DUO).WithGroundUnitForPlayer(2, VILLAIN).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("the target must be a GROUND unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DUO).WithGroundUnitForPlayer(1, VILLAIN).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).not.toContain(g.state.player2.spaceArena[0].playId);
    expect(ids).toHaveLength(2); // the two friendly ground units
  });

  it("2 damage can defeat a unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DUO).WithGroundUnitForPlayer(1, VILLAIN).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player2.groundArena[0].damage = 1;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
