import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, SHIELD, MARINE, XWING } = F;

// LAW_113 Shield Drive Outfitter — 1/3 Ground, cost 1.
// "When Played: You may pay 1 resource. If you do, give a Shield token to a unit."
const OUTFITTER = Cards.units.law.shieldDriveOutfitter;
const readyCount = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => r.ready).length;

describe("LAW_113 Shield Drive Outfitter", () => {
  it("pays 1 resource and gives a Shield token to the chosen unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, OUTFITTER).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    const afterPlay = readyCount(g);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(readyCount(g)).toBe(afterPlay - 1);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("the Shield may go to ANY unit — an enemy, in either arena", async () => {
    const g = load(board().WithCardInHandForPlayer(1, OUTFITTER).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toContain(g.state.player2.spaceArena[0].playId);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(count(g.state.player2.spaceArena[0], SHIELD)).toBe(1);
  });

  it("it may Shield itself", async () => {
    const g = load(board().WithCardInHandForPlayer(1, OUTFITTER).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("declining pays nothing and gives no Shield", async () => {
    const g = load(board().WithCardInHandForPlayer(1, OUTFITTER).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    const afterPlay = readyCount(g);
    await g.chooseNoAsync(1);
    expect(readyCount(g)).toBe(afterPlay);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(0);
  });

  it("control: with no resource left to pay, there is no offer at all", async () => {
    const g = load(board().WithCardInHandForPlayer(1, OUTFITTER).Build());
    for (const r of g.state.player1.resources.slice(1)) r.ready = false; // exactly one ready: spent on the unit
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });
});
