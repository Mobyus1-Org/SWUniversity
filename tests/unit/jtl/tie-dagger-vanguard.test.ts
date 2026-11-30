import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, CSF, MARINE } = F;

// JTL_239 TIE Dagger Vanguard — 2/2 Space, cost 3. "When Played: You may deal 2 damage to a damaged unit."
const DAGGER = Cards.units.jtl.tieDaggerVanguard;

describe("JTL_239 TIE Dagger Vanguard", () => {
  it("deals 2 damage to a damaged unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DAGGER).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].damage = 1;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("may target a FRIENDLY damaged unit too — and defeat it", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DAGGER).WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.player1.groundArena[0].damage = 2;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("declining deals nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DAGGER).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].damage = 1;
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("control: an undamaged board raises no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, DAGGER).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});
