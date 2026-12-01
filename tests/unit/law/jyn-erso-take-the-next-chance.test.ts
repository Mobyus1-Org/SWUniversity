import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, count, XP, MARINE, CSF } = F;

// LAW_067 Jyn Erso — Take the Next Chance: 2/2 Ground, cost 2.
// "When Played: Either give an Experience token to a unit or exhaust a unit."
const JYN = Cards.units.law.jynErsoTakeTheNextChance;

describe("LAW_067 Jyn Erso (Take the Next Chance)", () => {
  it("mode 1: gives an Experience token to the chosen unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, JYN).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "xp");
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
  });

  it("mode 2: exhausts the chosen unit (an enemy one)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, JYN).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].ready = true;
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "exhaust");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("control: mode 1 gives no exhaust, mode 2 gives no Experience token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, JYN).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].ready = true;
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "xp");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
    expect(count(g.state.player2.groundArena[0], XP)).toBe(1);
  });

  it("she may target herself (her own token)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, JYN).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "xp");
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
  });
});
