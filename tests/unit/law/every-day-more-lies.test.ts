import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.law.everyDayMoreLies;

describe("LAW_204 Every Day, More Lies", () => {
  it("each player discards a card", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, CSF)
      .WithCardInHandForPlayer(2, MARINE));
    await play(g);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(2, 0);
    expect(hand(g)).toHaveLength(0);
    expect(hand(g, 2)).toHaveLength(0);
  });

  it("an opponent still discards when you have no other card", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE));
    await play(g);
    await g.chooseCardFromHandAsync(2, 0);
    expect(hand(g, 2)).toHaveLength(0);
  });
});
