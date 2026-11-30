import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE } = F;

// JTL_235 Commandeer — Event, cost 5. "Take control of a non-leader Vehicle unit that costs 6 or less
// without a Pilot on it. If you do, ready it. At the start of the next regroup phase, return that
// unit to its owner's hand."
const COMMANDEER = Cards.events.jtl.commandeer;
const CRUISER = Cards.units.jtl.jediLightCruiser;     // 6/7 Space Vehicle, cost 6
const CATAMARAN = Cards.units.hmw.coastalCatamarans;  // 8/8 Ground Vehicle, cost 7
const PILOT = Cards.units.jtl.astromechPilot;         // attached as an upgrade it is a Pilot

function game(extra: (b: ReturnType<typeof board>) => ReturnType<typeof board>) {
  return load(extra(board().WithCardInHandForPlayer(1, COMMANDEER)
    .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE)
    .WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE)).Build());
}

describe("JTL_235 Commandeer", () => {
  it("takes control of the Vehicle and readies it", async () => {
    const g = game(b => b.WithSpaceUnitForPlayer(2, CRUISER));
    g.state.player2.spaceArena[0].ready = false;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(g.state.player1.spaceArena).toHaveLength(1);
    expect(g.state.player1.spaceArena[0].controller).toBe(1);
    expect(g.state.player1.spaceArena[0].ready).toBe(true);
  });

  it("returns it to its OWNER's hand at the start of the regroup phase", async () => {
    const g = game(b => b.WithSpaceUnitForPlayer(2, CRUISER));
    const handBefore = g.state.player2.hand.length;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});

    expect(g.state.player1.spaceArena).toHaveLength(0);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    // Back in Player 2's hand: it was there to begin with? No — it started in play, so +1 beyond the regroup draw of 2.
    expect(g.state.player2.hand.length).toBe(handBefore + 1 + 2);
    expect(g.state.player2.hand.some(c => c.cardId === CRUISER)).toBe(true);
  });

  it("it stays under your control for the whole action phase (it can attack)", async () => {
    const g = game(b => b.WithSpaceUnitForPlayer(2, CRUISER));
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    await g.attackWithSpaceUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(16);
  });

  it("if it is defeated before the regroup it goes to its OWNER's discard, and the regroup is unaffected", async () => {
    const g = game(b => b.WithSpaceUnitForPlayer(2, CRUISER).WithCardInHandForPlayer(2, Cards.events.sor.vanquish)
      .FillResourcesForPlayer(2, MARINE, 14));
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    const stolen = g.state.player1.spaceArena[0].playId;
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [stolen], 2);
    expect(g.state.player2.discard.some(c => c.cardId === CRUISER)).toBe(true);
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.state.player2.hand.some(c => c.cardId === CRUISER)).toBe(false);
  });

  it("cost boundary: a 7-cost Vehicle is not a legal target, a 6-cost one is", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, CATAMARAN).WithSpaceUnitForPlayer(2, CRUISER));
    await playFromHand(g, 0);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player2.spaceArena[0].playId]);
  });

  it("a Vehicle with a Pilot on it is not a legal target", async () => {
    const g = game(b => b.WithSpaceUnitForPlayer(2, CRUISER));
    g.state.player2.spaceArena[0].upgrades.push(F.up(PILOT, 2));
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.spaceArena).toHaveLength(1);
  });

  it("a non-Vehicle unit is not a legal target", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, MARINE));
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("control: an Experience/Shield token is not a Pilot, so a token-upgraded Vehicle is still takeable", async () => {
    const g = game(b => b.WithSpaceUnitForPlayer(2, CRUISER));
    g.state.player2.spaceArena[0].upgrades.push(F.up(F.XP, 2));
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(g.state.player1.spaceArena).toHaveLength(1);
  });
});
