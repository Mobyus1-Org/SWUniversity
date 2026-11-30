import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackUnit, pick, prompt, playFromHand, up, MARINE, CSF } = F;

// JTL_260 Death Star Plans — Upgrade, cost 2, +0/+0.
// "When attached unit is attacked: The attacking player takes control of this upgrade and attaches
//  it to a unit they control. Attached unit gains: 'The first unit you play each round costs 2
//  resources less.'"
const PLANS = Cards.upgrades.jtl.deathStarPlans;
const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;
const plansOn = (u: { upgrades: { cardId: string }[] }) => u.upgrades.filter(x => x.cardId === PLANS).length;

describe("JTL_260 Death Star Plans — when attached unit is attacked", () => {
  it("the attacker takes control and attaches it to a unit THEY control", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(PLANS, 2));
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    // The upgrade's new host is chosen among the attacker's own units.
    await pick(g, [g.state.player1.groundArena[1].playId]);
    expect(plansOn(g.state.player2.groundArena[0])).toBe(0);
    expect(plansOn(g.state.player1.groundArena[1])).toBe(1);
    expect(g.state.player1.groundArena[1].upgrades.find(x => x.cardId === PLANS)!.controller).toBe(1);
  });

  it("it may land on the attacking unit itself", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(PLANS, 2));
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(plansOn(g.state.player1.groundArena[0])).toBe(1);
  });

  it("only the attacker's own units are offered", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(PLANS, 2));
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
  });

  it("attacking a BASE does not trigger it (nothing is 'attached unit is attacked')", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(PLANS, 2));
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(plansOn(g.state.player2.groundArena[0])).toBe(1);
  });

  it("control: your OWN unit being attacked by the opponent hands it to THEM (symmetry)", async () => {
    const g = load(board().WithActivePlayer(2).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player1.groundArena[0].upgrades.push(up(PLANS, 1));
    await g.attackWithGroundUnitAsync(2, 0);
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: [g.state.player1.groundArena[0].playId] });
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: [g.state.player2.groundArena[0].playId] });
    expect(plansOn(g.state.player2.groundArena[0])).toBe(1);
    expect(plansOn(g.state.player1.groundArena[0])).toBe(0);
  });
});

describe("JTL_260 Death Star Plans — the first unit you play each round costs 2 less", () => {
  const withPlans = () => board()
    .WithGroundUnitForPlayer(1, CSF)
    .WithCardInHandForPlayer(1, MARINE)
    .WithCardInHandForPlayer(1, MARINE);

  it("the first unit played costs 2 less (a 2-cost Marine is free)", async () => {
    const g = load(withPlans().Build());
    g.state.player1.groundArena[0].upgrades.push(up(PLANS, 1));
    const before = spent(g);
    await playFromHand(g, 0);
    expect(spent(g) - before).toBe(0);
  });

  it("the SECOND unit that round pays full price", async () => {
    const g = load(withPlans().Build());
    g.state.player1.groundArena[0].upgrades.push(up(PLANS, 1));
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "pass-action", {});
    const before = spent(g);
    await playFromHand(g, 0);
    expect(spent(g) - before).toBe(2);
  });

  it("control: without the upgrade the first unit costs full price", async () => {
    const g = load(withPlans().Build());
    const before = spent(g);
    await playFromHand(g, 0);
    expect(spent(g) - before).toBe(2);
  });

  it("two copies stack: 4 less on the first unit", async () => {
    const g = load(withPlans().WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.player1.groundArena[0].upgrades.push(up(PLANS, 1));
    g.state.player1.groundArena[1].upgrades.push(up(PLANS, 1));
    const before = spent(g);
    await playFromHand(g, 0);
    expect(spent(g) - before).toBe(0); // 2 − 4 floors at 0
  });

  it("only works for the controller of the host: the opponent's copy doesn't discount me", async () => {
    const g = load(withPlans().WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(PLANS, 2));
    const before = spent(g);
    await playFromHand(g, 0);
    expect(spent(g) - before).toBe(2);
  });

  it("after the swap, the NEW controller gets the discount and the old one loses it", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(1, MARINE).Build());
    g.state.player2.groundArena[0].upgrades.push(up(PLANS, 2));
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    const before = spent(g);
    await playFromHand(g, 0);
    expect(spent(g) - before).toBe(0);
  });
});
