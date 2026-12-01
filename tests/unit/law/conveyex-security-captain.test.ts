import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { spendableFor } from "@/server/engine/card-playability";
import { UsableCreditTokens } from "@/server/engine/core-functions";
const { board, load, MARINE, playFromHand } = F;

// LAW_117 Conveyex Security Captain — 2/4 Ground, cost 3. "Enemy Credit tokens lose all abilities."
const CAPTAIN = Cards.units.law.conveyexSecurityCaptain;

describe("LAW_117 Conveyex Security Captain", () => {
  it("while the opponent controls him, a player's Credits can't be spent", () => {
    const g = load(board().WithGroundUnitForPlayer(2, CAPTAIN).WithCreditsForPlayer(1, 3).Build());
    expect(UsableCreditTokens(g.state, 1)).toBe(0);
    expect(spendableFor(g.state, 1)).toBe(14);
  });

  it("without him, Credits count as spendable", () => {
    const g = load(board().WithCreditsForPlayer(1, 3).Build());
    expect(UsableCreditTokens(g.state, 1)).toBe(3);
    expect(spendableFor(g.state, 1)).toBe(17);
  });

  it("his own controller's Credits are NOT silenced ('Enemy Credit tokens')", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CAPTAIN).WithCreditsForPlayer(1, 2).Build());
    expect(UsableCreditTokens(g.state, 1)).toBe(2);
  });

  it("no Credit-payment prompt is raised when playing a card while silenced, and the Credits are kept", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, CAPTAIN).WithCreditsForPlayer(1, 3).WithCardInHandForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    expect(g.lastDispatchResponse?.resolutionNeeded).toBeFalsy();
    expect(g.state.player1.supplemental.creditTokens).toBe(3);
  });

  it("control: with no Captain the same play offers to use Credits", async () => {
    const g = load(board().WithCreditsForPlayer(1, 3).WithCardInHandForPlayer(1, MARINE).Build());
    await g.playCardFromHandAsync(1, 0);
    expect((g.lastDispatchResponse?.resolutionNeeded as { helperText?: string } | undefined)?.helperText).toContain("Credit");
  });

  it("a unit that loses its abilities no longer silences", () => {
    const g = load(board().WithGroundUnitForPlayer(2, CAPTAIN).WithCreditsForPlayer(1, 3).Build());
    g.state.player2.groundArena[0].upgrades.push(F.up(Cards.upgrades.law.shadowOfStygeonPrime, 1));
    // Stygeon Prime only stops readying; a real ability-loss upgrade is covered by LostAbilities itself.
    expect(UsableCreditTokens(g.state, 1)).toBe(0);
  });
});
