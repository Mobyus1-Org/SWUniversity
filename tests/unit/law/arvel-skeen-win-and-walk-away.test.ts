import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, attackBase, pick, prompt, MARINE, CSF } = F;

// LAW_191 Arvel Skeen — Win and Walk Away: 4/3 Ground, cost 3. "When Played/On Attack: You may defeat a Credit
// token (belonging to any player). If you do, deal 1 damage to a unit or base."
const ARVEL = Cards.units.law.arvelSkeenWinAndWalkAway;
async function play(g: ReturnType<typeof load>) {
  await playFromHand(g, 0);
  const r = prompt(g) as { helperText?: string } | null;
  if (r?.helperText?.startsWith("Use") && r.helperText.includes("Credit")) await g.chooseNoAsync(1);
}

describe("LAW_191 Arvel Skeen (Win and Walk Away)", () => {
  it("When Played: defeats your own Credit, then 1 damage to a unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ARVEL).WithCreditsForPlayer(1, 2).WithGroundUnitForPlayer(2, CSF).Build());
    await play(g);
    await g.chooseOptionAsync(1, "p1");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("…or the OPPONENT's Credit, and the damage may go to a base", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ARVEL).WithCreditsForPlayer(2, 1).Build());
    await play(g);
    await g.chooseOptionAsync(1, "p2");
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.supplemental.creditTokens).toBe(0);
    expect(g.state.player2.base.damage).toBe(11);
  });

  it("declining the Credit means no damage", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ARVEL).WithCreditsForPlayer(1, 1).WithGroundUnitForPlayer(2, CSF).Build());
    await play(g);
    await g.chooseOptionAsync(1, "none");
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("control: with no Credit anywhere, no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ARVEL).WithGroundUnitForPlayer(2, CSF).Build());
    await play(g);
    expect(prompt(g)).toBeNull();
  });

  it("On Attack offers the same", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ARVEL).WithCreditsForPlayer(1, 1).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackBase(g, 0);
    await g.chooseOptionAsync(1, "p1");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    expect(g.state.player1.supplemental.creditTokens).toBe(0);
  });

  it("the 1 damage can defeat a unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ARVEL).WithCreditsForPlayer(1, 1).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player2.groundArena[0].damage = 2;
    await play(g);
    await g.chooseOptionAsync(1, "p1");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
