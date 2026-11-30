import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, count, SHIELD, XP, MARINE } = F;

// LAW_037 Han Solo — Hibernation Sick: 1/1 Ground, cost 1.
// "Shielded. On Attack: Give an Experience token to this unit."
const HAN = Cards.units.law.hanSoloHibernationSick;

describe("LAW_037 Han Solo (Hibernation Sick)", () => {
  it("Shielded: playing him gives him a Shield token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, HAN).Build());
    await F.playFromHand(g, 0);
    const han = g.state.player1.groundArena.find(u => u.cardId === HAN)!;
    expect(count(han, SHIELD)).toBe(1);
  });

  it("On Attack gives an Experience token to himself", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, HAN).Build());
    await attackBase(g);
    const han = g.state.player1.groundArena.find(u => u.cardId === HAN)!;
    expect(count(han, XP)).toBe(1);
  });

  it("the token lands before combat, so he hits for 2 (1 power + the token)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, HAN).Build());
    await attackBase(g);
    expect(g.state.player2.base.damage).toBe(12); // 10 + 2
  });

  it("control: another unit attacking gives him nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, HAN).WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 1);
    const han = g.state.player1.groundArena.find(u => u.cardId === HAN)!;
    expect(count(han, XP)).toBe(0);
  });
});
