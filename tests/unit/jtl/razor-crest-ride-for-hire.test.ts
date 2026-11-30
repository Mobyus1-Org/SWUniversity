import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const { board, load, pick, prompt, MARINE, CSF, XWING } = F;

// JTL_223 Razor Crest — Ride For Hire: 3/5 Space, cost 4, Cunning.
// "When a Pilot attaches to this unit: You may return a non-leader unit that costs 2 or less or an
//  exhausted non-leader unit that costs 4 or less to its owner's hand."
const CREST = Cards.units.jtl.razorCrestRideForHire;
const ASTROMECH = Cards.units.jtl.astromechPilot; // Pilot; its own "may heal 2" comes up too

type G = ReturnType<typeof load>;
const build = (extra: (b: ReturnType<typeof board>) => ReturnType<typeof board> = b => b) =>
  load(extra(board().WithSpaceUnitForPlayer(1, CREST).WithCardInHandForPlayer(1, ASTROMECH)).Build());

/** Plays Astromech as a Pilot on the Razor Crest and declines Astromech's own heal. */
async function attachPilot(g: G) {
  await g.playCardFromHandAsync(1, 0);
  await g.chooseOptionAsync(1, "Play as Pilot");
  await g.choosePilotVehicleSpaceAsync(1, 0);
  // Astromech's own When Played (heal 2 — a unit must be damaged for it to ask) never comes up here.
}

describe("JTL_223 Razor Crest (Ride For Hire)", () => {
  it("returns a unit costing 2 or less (a Battlefield Marine) to its owner's hand", async () => {
    const g = build(b => b.WithGroundUnitForPlayer(2, MARINE));
    const handBefore = g.state.player2.hand.length;
    await attachPilot(g);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.hand.length).toBe(handBefore + 1);
  });

  it("an EXHAUSTED unit costing 4 or less qualifies (Consular Security Force, cost 4)", async () => {
    const g = build(b => b.WithGroundUnitForPlayer(2, CSF));
    g.state.player2.groundArena[0].ready = false;
    await attachPilot(g);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("control: a READY unit costing 4 is not offered", async () => {
    const g = build(b => b.WithGroundUnitForPlayer(2, CSF));
    g.state.player2.groundArena[0].ready = true;
    await attachPilot(g);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("control: an exhausted unit costing 5 is not offered", async () => {
    const g = build(b => b.WithSpaceUnitForPlayer(2, Cards.units.jtl.blackSquadronScoutWing)); // cost 5
    g.state.player2.spaceArena[0].ready = false;
    await attachPilot(g);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.spaceArena).toHaveLength(1);
  });

  it("may be declined", async () => {
    const g = build(b => b.WithGroundUnitForPlayer(2, MARINE));
    await attachPilot(g);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("may return one of YOUR OWN units, or the Razor Crest itself when exhausted (cost 4)", async () => {
    const g = build();
    g.state.player1.spaceArena[0].ready = false;
    await attachPilot(g);
    await g.chooseYesAsync(1);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toContain(g.state.player1.spaceArena[0].playId);
  });

  it("a Pilot LEADER deploying onto it triggers it as well", async () => {
    const g = load(board(Cards.leaders.jtl.wedgeAntilles).WithSpaceUnitForPlayer(1, CREST).WithGroundUnitForPlayer(2, MARINE).Build());
    await g.deployLeaderAsync(1);
    await g.chooseOptionAsync(1, "Deploy as Pilot");
    await pick(g, [g.state.player1.spaceArena[0].playId]);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("a Pilot RELOCATED onto it counts as attaching (Evidence of the Crime moves an enemy Pilot)", async () => {
    const up = (cardId: string, controller: 1 | 2) => GameStateBuilder.Upgrade(cardId, controller);
    const g = load(board().WithSpaceUnitForPlayer(1, CREST).WithSpaceUnitForPlayer(2, XWING)
      .WithUpgradesOnSpaceUnitForPlayer(2, 0, [up(ASTROMECH, 2)])
      .WithGroundUnitForPlayer(2, MARINE)
      .WithCardInHandForPlayer(1, Cards.events.shd.evidenceOfTheCrime).Build());
    await g.playCardFromHandAsync(1, 0);
    await g.chooseUpgradeOnSpaceUnitAsync(1, 2, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId]); // move the Pilot onto the Razor Crest
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("control: attaching a NON-Pilot upgrade does not trigger it", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, CREST).WithGroundUnitForPlayer(2, MARINE)
      .WithCardInHandForPlayer(1, Cards.upgrades.sor.resilient).Build());
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("a token unit costing 0 is returnable (and simply set aside)", async () => {
    const g = build(b => b.WithSpaceUnitForPlayer(2, XWING));
    await attachPilot(g);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(g.state.player2.spaceArena).toHaveLength(0);
  });
});
