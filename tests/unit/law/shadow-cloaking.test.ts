import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, count, SHIELD, MARINE, CSF } = F;

// LAW_043 Shadow Cloaking — Event, cost 5. "Ready a unit and give a Shield token to it."
const CLOAK = Cards.events.law.shadowCloaking;

describe("LAW_043 Shadow Cloaking", () => {
  it("readies the chosen unit and gives it a Shield token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CLOAK).WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.player1.groundArena[0].ready = false;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("works on an ENEMY unit too ('a unit')", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CLOAK).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].ready = false;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
    expect(count(g.state.player2.groundArena[0], SHIELD)).toBe(1);
  });

  it("a unit that is already ready still gets the Shield", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CLOAK).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });
});
