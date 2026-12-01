import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, MARINE } = F;

// LAW_223 Rose Tico — Now It's Worth It: 5/5 Ground, cost 5. "If you control a non-unique unit, this unit
// enters play ready."
const ROSE = Cards.units.law.roseTicoNowItsWorthIt;

describe("LAW_223 Rose Tico (Now It's Worth It)", () => {
  it("enters READY while you control a non-unique unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ROSE).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena.find(u => u.cardId === ROSE)!.ready).toBe(true);
  });

  it("enters exhausted with no units at all", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ROSE).Build());
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("enters exhausted when your only other unit is UNIQUE", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ROSE).WithGroundUnitForPlayer(1, Cards.units.law.finnLookingCloser).Build());
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena.find(u => u.cardId === ROSE)!.ready).toBe(false);
  });

  it("an ENEMY non-unique unit doesn't count", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ROSE).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("a non-unique TOKEN unit counts (a token is non-unique)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ROSE).WithSpaceUnitForPlayer(1, F.XWING).Build());
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
