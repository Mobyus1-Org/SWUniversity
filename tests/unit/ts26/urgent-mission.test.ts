import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.urgentMission;

describe("TS26_64 Urgent Mission", () => {
  it("deals 2 damage to your base and draws 2", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C)
      .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    await play(g);
    expect(g.state.player1.base.damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(0);
    expect(hand(g)).toHaveLength(2);
  });
});
