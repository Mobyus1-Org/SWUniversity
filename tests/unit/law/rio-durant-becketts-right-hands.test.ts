import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, SHIELD, MARINE, CSF } = F;

// LAW_093 Rio Durant — Beckett's Right Hands: 2/5 Ground, cost 4. "When Played: You may return a non-leader
// unit that costs 3 or less to its owner's hand. Then, its owner may play it for free. It gains Shielded for
// this phase."
const RIO = Cards.units.law.rioDurantBecketts;
const offered = (g: ReturnType<typeof load>) => (prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
const spent2 = (g: ReturnType<typeof load>) => g.state.player2.resources.filter(r => !r.ready).length;

describe("LAW_093 Rio Durant (Beckett's Right Hands)", () => {
  it("returns an enemy unit; ITS OWNER may replay it for free and it gains Shielded", async () => {
    const g = load(board().WithCardInHandForPlayer(1, RIO).WithGroundUnitForPlayer(2, MARINE).FillResourcesForPlayer(2, MARINE, 14).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
    const hand = g.state.player2.hand;
    const before = spent2(g);
    await g.dispatchAsync(2, "choose-target", { targetZones: ["Hand"], targetPlayers: [2], targetIndices: [hand.length - 1] });
    expect(spent2(g)).toBe(before); // free
    const back = g.state.player2.groundArena.find(u => u.cardId === MARINE)!;
    expect(back.controller).toBe(2);
    expect(count(back, SHIELD)).toBe(1);
  });

  it("the owner may decline the replay: the unit just stays in their hand", async () => {
    const g = load(board().WithCardInHandForPlayer(1, RIO).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.dispatchAsync(2, "choose-target", {});
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.hand.some(c => c.cardId === MARINE)).toBe(true);
  });

  it("returning one of YOUR OWN units: you are its owner and may replay it free, Shielded", async () => {
    const g = load(board().WithCardInHandForPlayer(1, RIO).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    await g.dispatchAsync(1, "choose-target", { targetZones: ["Hand"], targetPlayers: [1], targetIndices: [g.state.player1.hand.length - 1] });
    expect(count(g.state.player1.groundArena.find(u => u.cardId === MARINE)!, SHIELD)).toBe(1);
  });

  it("only units costing 3 or less are offered (a 4-cost unit is not)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, RIO).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    expect(offered(g)).not.toContain(g.state.player2.groundArena.find(u => u.cardId === CSF)!.playId);
    expect(offered(g)).toContain(g.state.player2.groundArena.find(u => u.cardId === MARINE)!.playId);
  });

  it("declining the return does nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, RIO).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });
});
