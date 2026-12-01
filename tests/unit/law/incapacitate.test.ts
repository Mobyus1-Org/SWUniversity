import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, power, hp, MARINE, CSF } = F;

// LAW_131 Incapacitate — Event, cost 2. "Give a unit –2/–2 for this phase."
const INCAP = Cards.events.law.incapacitate;

describe("LAW_131 Incapacitate", () => {
  it("gives the chosen unit –2/–2", async () => {
    const g = load(board().WithCardInHandForPlayer(1, INCAP).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(power(g.state.player2.groundArena[0])).toBe(1);
    expect(hp(g.state.player2.groundArena[0])).toBe(5);
  });

  it("can defeat a unit whose damage now meets its HP", async () => {
    const g = load(board().WithCardInHandForPlayer(1, INCAP).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player2.groundArena[0].damage = 2; // 3 HP → 1 HP
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("works on a friendly unit too", async () => {
    const g = load(board().WithCardInHandForPlayer(1, INCAP).WithGroundUnitForPlayer(1, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(power(g.state.player1.groundArena[0])).toBe(1);
  });

  it("a phase effect: not permanent", async () => {
    const g = load(board().WithCardInHandForPlayer(1, INCAP).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.currentEffects.some(e => e.duration === "Phase")).toBe(true);
  });
});
