import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";
const { board, load, playFromHand, pick, prompt, attackBase, MARINE, CSF } = F;

// LAW_089 Kanan Jarrus — Spectre One: 3/4 Ground, cost 4 (Cunning, Vigilance, Heroism).
// "Restore 1. When Played: You may return a non-leader unit that costs 2 or less to its owner's hand. If
//  you control a Command or Aggression unit, you may return a non-leader unit that costs 4 or less instead."
const KANAN = Cards.units.law.kananJarrusSpectreOne;
const offered = (g: ReturnType<typeof load>) => (prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];

describe("LAW_089 Kanan Jarrus (Spectre One)", () => {
  it("returns a unit costing 2 or less (an enemy Battlefield Marine) to its owner's hand", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KANAN).WithGroundUnitForPlayer(2, MARINE).Build());
    const hand = g.state.player2.hand.length;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.hand.length).toBe(hand + 1);
  });

  it("without a Command or Aggression unit, a 4-cost unit is NOT offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KANAN).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("with a Command unit (Marine), the limit becomes 4 and a 4-cost unit is offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KANAN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    expect(offered(g)).toContain(g.state.player2.groundArena[0].playId);
  });

  it("the Command unit must be on YOUR side", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KANAN).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    expect(offered(g)).toEqual([g.state.player2.groundArena[0].playId]); // only the Marine
  });

  it("declining returns nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KANAN).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("Restore 1: attacking a base heals 1 from his own base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, KANAN).Build());
    await attackBase(g);
    expect(g.state.player1.base.damage).toBe(9);
  });

  it("Restore 1 is registered", () => {
    expect(RestoreAmount(KANAN)).toBe(1);
  });
});
