import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.sec.tradeFederationDelegates;

describe("SEC_191 Trade Federation Delegates", () => {
  it("When Played: creates 2 Spy tokens", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(units(g).filter(u => u.cardId === Cards.units.token.spy)).toHaveLength(2);
  });
});
