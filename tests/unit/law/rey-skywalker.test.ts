import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, attackBase, prompt, MARINE, CSF } = F;

// LAW_149 Rey — Skywalker: 9/9 Ground, cost 8. "Opponents can't take control of this unit. This unit can't
// be defeated by enemy card abilities."
const REY = Cards.units.law.reySkywalker;
const MAUL = Cards.units.law.maulMasterOfTheShadowCollective;
const VANQUISH = Cards.events.sor.vanquish;

describe("LAW_149 Rey (Skywalker)", () => {
  it("an enemy Vanquish can't defeat her", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithCardInHandForPlayer(2, VANQUISH).FillResourcesForPlayer(2, MARINE, 14).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    const offered = (prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
    if (offered.includes(g.state.player1.groundArena[0].playId)) await pick(g, [g.state.player1.groundArena[0].playId], 2);
    expect(g.state.player1.groundArena.some(u => u.cardId === REY)).toBe(true);
  });

  it("control: her OWN controller's Vanquish does defeat her ('enemy card abilities')", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithCardInHandForPlayer(1, VANQUISH).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("control: combat is not a card ability — she can still die in combat", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player1.groundArena[0].damage = 8;
    await g.dispatchAsync(1, "pass-action", {});
    await g.attackWithGroundUnitAsync(2, 0);
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: [g.state.player1.groundArena[0].playId] });
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("an opponent's Maul can't take control of her", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithGroundUnitForPlayer(2, MAUL).WithActivePlayer(2).Build());
    await g.attackWithGroundUnitAsync(2, 0);
    await g.chooseBaseAsync(2, 1);
    await g.chooseYesAsync(2);
    await pick(g, [g.state.player1.groundArena[0].playId], 2);
    expect(g.state.player1.groundArena.some(u => u.cardId === REY && u.controller === 1)).toBe(true);
    expect(g.state.player2.groundArena.some(u => u.cardId === REY)).toBe(false);
  });

  it("she attacks as a normal 9-power unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).Build());
    await attackBase(g, 0);
    expect(g.state.player2.base.damage).toBe(19);
  });
});
