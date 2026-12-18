import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

// LAW_151 Profiteering Hunter (Unit, cost 1, 1/3 Ground, Command)
//   "When Played: Another friendly unit gets +1/+1 for this phase."

const HUNTER = Cards.units.law.profiteeringHunter;
const MARINE = Cards.units.sor.battlefieldMarine;

describe("LAW_151 Profiteering Hunter", () => {
  it("gives the chosen OTHER friendly unit +1/+1 for the phase", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, HUNTER).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    expect(prompt(g)?.fromPlayIds).toEqual([marine.playId]); // not the Hunter, not the enemy
    await pick(g, 1, marine.playId);

    const buffed = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    expect(power(buffed)).toBe(4);
    expect(Unit.FromInterface(buffed).CurrentHP()).toBe(4);
    expect(power(g.state.player2.groundArena[0])).toBe(3);
  });

  it("with no other friendly unit there is no prompt", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
