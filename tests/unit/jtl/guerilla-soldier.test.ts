import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, CSF } = F;

// JTL_218 Guerilla Soldier — 2/3 Ground, cost 3.
// "When Played: Deal 3 indirect damage to a player. If a base is damaged this way, ready this unit."
const SOLDIER = Cards.units.jtl.guerillaSoldier;
const soldier = (g: ReturnType<typeof load>) => g.state.player1.groundArena.find(u => u.cardId === SOLDIER)!;

describe("JTL_218 Guerilla Soldier", () => {
  it("opponent with no units: all 3 hit their base, and the Soldier is ready", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SOLDIER).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(1, "choose-option", { option: "Opponent" });
    expect(g.state.player2.base.damage).toBe(13);
    expect(soldier(g).ready).toBe(true);
  });

  it("assigned partly to the base: the Soldier readies", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SOLDIER).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(1, "choose-option", { option: "Opponent" });
    await g.dispatchAsync(2, "choose-target", { spreadDamageAssignments: [
      { playId: "player2.base", damage: 1 },
      { playId: g.state.player2.groundArena[0].playId, damage: 2 },
    ] });
    expect(g.state.player2.base.damage).toBe(11);
    expect(soldier(g).ready).toBe(true);
  });

  it("control: assigned entirely to units — no base damaged, the Soldier stays exhausted", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SOLDIER).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(1, "choose-option", { option: "Opponent" });
    await g.dispatchAsync(2, "choose-target", { spreadDamageAssignments: [
      { playId: g.state.player2.groundArena[0].playId, damage: 3 },
    ] });
    expect(g.state.player2.base.damage).toBe(10);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
    expect(soldier(g).ready).toBe(false);
  });

  it("aimed at yourself, hitting your own base, still readies it", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SOLDIER).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(1, "choose-option", { option: "Yourself" });
    await g.dispatchAsync(1, "choose-target", { spreadDamageAssignments: [{ playId: "player1.base", damage: 2 }, { playId: soldier(g).playId, damage: 1 }] });
    expect(g.state.player1.base.damage).toBe(12);
    expect(soldier(g).ready).toBe(true);
  });
});
