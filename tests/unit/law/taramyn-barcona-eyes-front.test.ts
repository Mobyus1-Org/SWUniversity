import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, XP, MARINE } = F;

// LAW_040 Taramyn Barcona — Eyes Front!: 4/6 Ground, cost 5. "When Played: You may defeat a Credit token
// (belonging to any player). If you do, give an Experience token to this unit and another friendly unit."
const TARAMYN = Cards.units.law.taramynBarcona;
/** Plays Taramyn, paying with resources when a Credit offer comes first. */
async function play(g: ReturnType<typeof load>) {
  await playFromHand(g, 0);
  const r = prompt(g) as { helperText?: string } | null;
  if (r?.helperText?.startsWith("Use") && r.helperText.includes("Credit")) await g.chooseNoAsync(1);
}
const options = (g: ReturnType<typeof load>) => (prompt(g) as { options?: string[] } | null)?.options ?? [];

describe("LAW_040 Taramyn Barcona (Eyes Front!)", () => {
  it("defeats one of YOUR Credits: Experience tokens to himself and another friendly unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithGroundUnitForPlayer(1, MARINE).WithCreditsForPlayer(1, 2).Build());
    await play(g);
    await g.chooseOptionAsync(1, "p1");
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(count(g.state.player1.groundArena.find(u => u.cardId === TARAMYN)!, XP)).toBe(1);
    expect(count(g.state.player1.groundArena.find(u => u.cardId === MARINE)!, XP)).toBe(1);
  });

  it("may defeat the OPPONENT's Credit instead", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithGroundUnitForPlayer(1, MARINE).WithCreditsForPlayer(1, 1).WithCreditsForPlayer(2, 1).Build());
    await play(g);
    await g.chooseOptionAsync(1, "p2");
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(g.state.player2.supplemental.creditTokens).toBe(0);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
  });

  it("only players who actually hold a Credit are offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithCreditsForPlayer(2, 1).Build());
    await play(g);
    expect(options(g)).toEqual(["p2", "none"]);
  });

  it("declining defeats nothing and gives no Experience", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithGroundUnitForPlayer(1, MARINE).WithCreditsForPlayer(1, 2).Build());
    await play(g);
    await g.chooseOptionAsync(1, "none");
    expect(g.state.player1.supplemental.creditTokens).toBe(2);
    expect(count(g.state.player1.groundArena.find(u => u.cardId === TARAMYN)!, XP)).toBe(0);
    expect(prompt(g)).toBeNull();
  });

  it("control: with no Credit anywhere there is no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithGroundUnitForPlayer(1, MARINE).Build());
    await play(g);
    expect(prompt(g)).toBeNull();
  });

  it("with no OTHER friendly unit the Credit is still defeated and he still gets his token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithCreditsForPlayer(1, 1).Build());
    await play(g);
    await g.chooseOptionAsync(1, "p1");
    expect(prompt(g)).toBeNull();
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
    expect(g.state.player1.supplemental.creditTokens).toBe(0);
  });

  it("the second Experience token can't go to Taramyn himself ('another friendly unit')", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TARAMYN).WithGroundUnitForPlayer(1, MARINE).WithCreditsForPlayer(1, 1).Build());
    await play(g);
    await g.chooseOptionAsync(1, "p1");
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
  });
});
