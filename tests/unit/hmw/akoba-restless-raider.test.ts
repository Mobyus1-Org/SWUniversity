import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, power } from "../priority-fixtures";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";

// HMW_052 A'Koba — Restless Raider (Unit, cost 2, 1/4 Ground, unique)
//   "Raid 1. When Played: Give a unit +2/+0 for this phase."

const AKOBA = Cards.units.hmw.akobaRestlessRaider;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3

describe("HMW_052 A'Koba — Restless Raider", () => {
  it("has Raid 1", () => {
    expect(RaidAmount(AKOBA)).toBe(1);
  });

  it("When Played: any unit — friendly, enemy or A'Koba himself — can get +2/+0 for the phase", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, AKOBA).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    expect(prompt(g)?.fromPlayIds).toHaveLength(3);
    const enemy = g.state.player2.groundArena[0];
    await pick(g, 1, enemy.playId);

    expect(power(g.state.player2.groundArena[0])).toBe(5);
    expect(power(g.state.player1.groundArena.find(u => u.cardId === MARINE)!)).toBe(3);
  });

  it("can pick himself", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, AKOBA).Build());

    await g.playCardFromHandAsync(1, 0);
    const self = g.state.player1.groundArena[0];
    await pick(g, 1, self.playId);

    expect(power(g.state.player1.groundArena[0])).toBe(3); // 1 + 2
  });
});
