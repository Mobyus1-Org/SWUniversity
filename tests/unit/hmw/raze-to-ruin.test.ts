import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });


const C = Cards.events.hmw.razeToRuin;

// HMW_161 Raze to Ruin: "Each player discards all but 3 cards from their hand."
describe("HMW_161 Raze to Ruin", () => {
  const setup = (mine: number, theirs: number) => {
    let b = F.board().WithCardInHandForPlayer(1, C);
    for (let i = 0; i < mine; i++) b = b.WithCardInHandForPlayer(1, MARINE);
    for (let i = 0; i < theirs; i++) b = b.WithCardInHandForPlayer(2, MARINE);
    return F.load(b);
  };

  it("each player discards down to 3, you first", async () => {
    const g = setup(5, 4);
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)?.type).toBeTruthy();
    await discardAt(g, 0);
    await discardAt(g, 0);
    expect(me(g).hand).toHaveLength(3);
    expect(me(g, 2).hand).toHaveLength(4);
    await discardAt(g, 0, 2);
    expect(me(g, 2).hand).toHaveLength(3);
  });

  it("a player already at 3 or fewer discards nothing", async () => {
    const g = setup(2, 3);
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(2);
    expect(me(g, 2).hand).toHaveLength(3);
    expect(me(g).discard).toHaveLength(1); // only the event itself
  });

  it("only the opponent has to discard when you are at 3 or fewer", async () => {
    const g = setup(2, 5);
    await g.playCardFromHandAsync(1, 0);
    await discardAt(g, 0, 2);
    await discardAt(g, 0, 2);
    expect(me(g, 2).hand).toHaveLength(3);
    expect(me(g).hand).toHaveLength(2);
  });
});
