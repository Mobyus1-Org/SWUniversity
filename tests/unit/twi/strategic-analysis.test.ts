import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.twi.strategicAnalysis;

describe("TWI_175 Strategic Analysis", () => {
  it("draws 3 cards", async () => {
    let b = F.board().WithCardInHandForPlayer(1, C);
    for (let i = 0; i < 4; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
    const g = F.load(b);
    await play(g);
    expect(hand(g)).toHaveLength(3);
    expect(g.state.player1.deck).toHaveLength(1);
  });
});
