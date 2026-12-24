import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.armsDeal;

describe("TS26_68 Arms Deal", () => {
  it("each player draws 2", async () => {
    let b = F.board().WithCardInHandForPlayer(1, C);
    for (const p of [1, 2] as const) b = b.WithCardInDeckForPlayer(p, MARINE).WithCardInDeckForPlayer(p, CSF);
    const g = F.load(b);
    await play(g);
    expect(hand(g)).toHaveLength(2);
    expect(hand(g, 2)).toHaveLength(2);
  });
});
