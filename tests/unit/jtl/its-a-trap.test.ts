import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, MARINE, XWING } = F;

// JTL_209 It's a Trap — Event, cost 3. "If an opponent controls more space units than you, ready each
// space unit you control."
const TRAP = Cards.events.jtl.itsATrap;

describe("JTL_209 It's a Trap", () => {
  it("opponent has MORE space units: readies each of your space units", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRAP)
      .WithSpaceUnitForPlayer(1, XWING)
      .WithSpaceUnitForPlayer(2, XWING).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player1.spaceArena[0].ready = false;
    await playFromHand(g, 0);
    expect(g.state.player1.spaceArena[0].ready).toBe(true);
  });

  it("readies ALL of them, not just one", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRAP)
      .WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(1, XWING)
      .WithSpaceUnitForPlayer(2, XWING).WithSpaceUnitForPlayer(2, XWING).WithSpaceUnitForPlayer(2, XWING).Build());
    for (const u of g.state.player1.spaceArena) u.ready = false;
    await playFromHand(g, 0);
    expect(g.state.player1.spaceArena.every(u => u.ready)).toBe(true);
  });

  it("control: EQUAL space units — nothing is readied", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRAP)
      .WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player1.spaceArena[0].ready = false;
    await playFromHand(g, 0);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });

  it("control: you have MORE space units — nothing is readied", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRAP)
      .WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(2, XWING).Build());
    for (const u of g.state.player1.spaceArena) u.ready = false;
    await playFromHand(g, 0);
    expect(g.state.player1.spaceArena.every(u => !u.ready)).toBe(true);
  });

  it("ground units don't count toward the comparison and are not readied", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRAP)
      .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE)
      .WithSpaceUnitForPlayer(2, XWING).Build());
    for (const u of g.state.player1.groundArena) u.ready = false;
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena.every(u => !u.ready)).toBe(true);
  });
});
