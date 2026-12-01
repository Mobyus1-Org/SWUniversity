import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE, CSF } = F;

// LAW_065 4-LOM — Devious: 4/5 Ground, cost 5. "When Played: You may attack with a friendly Bounty Hunter
// unit, even if it's exhausted. It can't attack bases for this attack."
const LOM = Cards.units.law.fourLomDevious;
const HUNTER = Cards.units.law.highsinger; // 4/2 Droid / Bounty Hunter

describe("LAW_065 4-LOM (Devious)", () => {
  it("attacks with an EXHAUSTED friendly Bounty Hunter, hitting an enemy unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LOM).WithGroundUnitForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player1.groundArena[0].ready = false;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(4);
  });

  it("the chosen unit can't attack a base this attack", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LOM).WithGroundUnitForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseBaseAsync(1, 2);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("he may attack with HIMSELF (a Bounty Hunter), though he entered exhausted", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LOM).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
  });

  it("only Bounty Hunters are offered — a Battlefield Marine is not", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LOM).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).not.toContain(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId);
  });

  it("declining attacks with nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LOM).WithGroundUnitForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("with no enemy unit to attack, the attack simply doesn't happen", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LOM).WithGroundUnitForPlayer(1, HUNTER).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.base.damage).toBe(10);
  });
});
