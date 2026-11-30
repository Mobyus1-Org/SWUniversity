import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { playCost } from "@/server/engine/card-playability";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const INVINCIBLE = Cards.units.jtl.invincibleNavalAdversary;
const NUTE = Cards.units.hmw.nuteGunrayPerfectlyLegal;  // unique Separatist unit, cost 2
const PICADOR = Cards.units.hmw.geonosianPicador;       // NON-unique Separatist unit
const ASAJJ = Cards.leaders.ic27.asajjVentress;         // unique Separatist LEADER (Cunning/Villainy)

// JTL_191 Invincible — Naval Adversary: Cunning/Villainy, cost 6, 6/6 Space, unique.
//   "If you control a unique Separatist card, this unit costs 1 resource less to play."
//   "When you deploy a leader: You may return a non-leader unit that costs 3 or less to its owner's hand."
const cost = (g: ReturnType<typeof load>) => playCost(g.state, 1, INVINCIBLE);
const vader = Cards.leaders.sor.darthVader; // Aggression/Villainy: not Separatist, so a stable penalty baseline

describe("JTL_191 Invincible — cost", () => {
  const baseline = () => cost(load(board(vader).WithCardInHandForPlayer(1, INVINCIBLE).Build()));

  it("a unique Separatist UNIT in play makes it cost 1 less", () => {
    const g = load(board(vader).WithCardInHandForPlayer(1, INVINCIBLE).WithGroundUnitForPlayer(1, NUTE).Build());
    expect(cost(g)).toBe(baseline() - 1);
  });

  it("a unique Separatist LEADER card counts too", () => {
    const g = load(board(ASAJJ).WithCardInHandForPlayer(1, INVINCIBLE).Build());
    const none = cost(load(board(Cards.leaders.sor.sabineWren).WithCardInHandForPlayer(1, INVINCIBLE).Build()));
    // Asajj is Cunning/Villainy so her board has no aspect penalty; Sabine's has. Compare against the
    // printed 6: 6 − 1 = 5 with no penalty.
    expect(cost(g)).toBe(5);
    expect(none).toBeGreaterThan(5);
  });

  it("a NON-unique Separatist unit does not count", () => {
    const g = load(board(vader).WithCardInHandForPlayer(1, INVINCIBLE).WithGroundUnitForPlayer(1, PICADOR).Build());
    expect(cost(g)).toBe(baseline());
  });

  it("an ENEMY unique Separatist does not count", () => {
    const g = load(board(vader).WithCardInHandForPlayer(1, INVINCIBLE).WithGroundUnitForPlayer(2, NUTE).Build());
    expect(cost(g)).toBe(baseline());
  });

  it("a unique non-Separatist unit does not count", () => {
    const g = load(board(vader).WithCardInHandForPlayer(1, INVINCIBLE).WithGroundUnitForPlayer(1, Cards.units.ic27.generalHux).Build());
    expect(cost(g)).toBe(baseline());
  });
});

describe("JTL_191 Invincible — When you deploy a leader", () => {
  // Sabine deploys with 4+ resources. Invincible already in play on P1's side.
  const deployGame = () => load(board(Cards.leaders.sor.sabineWren)
    .WithSpaceUnitForPlayer(1, INVINCIBLE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());

  it("deploying a leader offers to return a non-leader unit costing 3 or less (either side)", async () => {
    const g = deployGame();
    await g.deployLeaderAsync(1);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    const ids = ((F.prompt(g) as { fromPlayIds: string[] }).fromPlayIds).sort();
    const expected = [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId, g.state.player2.groundArena.find(u => u.cardId === MARINE)!.playId].sort();
    expect(ids).toEqual(expected); // not the CSF (cost 4), not Sabine (a leader), not Invincible (cost 6)
  });

  it("Yes + pick: the unit returns to its OWNER's hand", async () => {
    const g = deployGame();
    await g.deployLeaderAsync(1);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(g.state.player2.hand.some(c => c.cardId === MARINE)).toBe(true);
    expect(g.state.player2.groundArena.some(u => u.cardId === MARINE)).toBe(false);
  });

  it("declining returns nothing", async () => {
    const g = deployGame();
    await g.deployLeaderAsync(1);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena.filter(u => u.cardId === MARINE)).toHaveLength(1);
  });

  it("the OPPONENT's leader deploying does not trigger it", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, INVINCIBLE).WithGroundUnitForPlayer(2, MARINE).WithActivePlayer(2)
      .FillResourcesForPlayer(2, MARINE, 14).Build());
    await g.deployLeaderAsync(2);
    expect(F.prompt(g)).toBeNull();
  });
});
