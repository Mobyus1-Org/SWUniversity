import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, attackUnit, MARINE, CSF } = F;

// LAW_130 Betrayed Trust — Event, cost 2. "Choose an enemy unit. For this phase, that unit can't deal combat damage."
const TRUST = Cards.events.law.betrayedTrust;

describe("LAW_130 Betrayed Trust", () => {
  it("the chosen enemy unit, DEFENDING, deals no combat damage back", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRUST).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
    expect(g.state.player2.groundArena).toHaveLength(0); // the Marine still takes (and dies to) combat damage
  });

  it("control: without the event the Marine hits back for 3", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(3);
  });

  it("the chosen unit, ATTACKING on their turn, deals no combat damage to the defender", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRUST).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.attackWithGroundUnitAsync(2, 0);
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: [g.state.player1.groundArena[0].playId] });
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });

  it("only ENEMY units are offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRUST).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("it only lasts for the phase (a Phase effect)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRUST).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.currentEffects.some(e => e.cardId === "LAW_130_no_combat" && e.duration === "Phase")).toBe(true);
  });
});
