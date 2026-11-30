import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, attackUnit, count, SHIELD, XP, MARINE, prompt } = F;

// LAW_032 Cad Bane — Now It's My Turn: 6/6 Ground, cost 6.
// "Shielded. Overwhelm. On Attack: Defeat any number of friendly Credit tokens. Give an Experience
//  token to this unit for each Credit defeated this way."
const BANE = Cards.units.law.cadBaneNowItsMyTurn;
const bane = (g: ReturnType<typeof load>) => g.state.player1.groundArena.find(u => u.cardId === BANE)!;

describe("LAW_032 Cad Bane (Now It's My Turn)", () => {
  it("Shielded: playing him gives him a Shield token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BANE).Build());
    await F.playFromHand(g, 0);
    expect(count(bane(g), SHIELD)).toBe(1);
  });

  it("defeating 2 of 3 Credits gives him 2 Experience tokens and leaves 1 Credit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BANE).WithCreditsForPlayer(1, 3).Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    await g.chooseOptionAsync(1, "2");
    expect(count(bane(g), XP)).toBe(2);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
  });

  it("the Experience tokens land before combat: 6 power + 2 = 8 to the base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BANE).WithCreditsForPlayer(1, 2).Build());
    await attackBase(g);
    await g.chooseOptionAsync(1, "2");
    expect(g.state.player2.base.damage).toBe(10 + 8);
  });

  it("'any number' includes zero: declining spends no Credit and gives no token", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BANE).WithCreditsForPlayer(1, 3).Build());
    await attackBase(g);
    await g.chooseOptionAsync(1, "0");
    expect(count(bane(g), XP)).toBe(0);
    expect(g.state.player1.supplemental.creditTokens).toBe(3);
  });

  it("with no Credits there is no prompt and the attack just resolves", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BANE).Build());
    await attackBase(g);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.base.damage).toBe(16);
  });

  it("Overwhelm: excess damage over a unit's HP goes to the base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BANE).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(13); // 10 + (6 - 3)
  });
});
