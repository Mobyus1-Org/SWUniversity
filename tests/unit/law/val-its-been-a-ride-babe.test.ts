import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, SHIELD, MARINE, CSF } = F;

// LAW_091 Val — It's Been a Ride, Babe: 2/4 Ground, cost 2.
// "When Played: Give a Shield token to another friendly unit. When Defeated: Give a Shield token to an enemy unit."
const VAL = Cards.units.law.valItsBeenARideBabe;

describe("LAW_091 Val (It's Been a Ride, Babe)", () => {
  it("When Played: Shields ANOTHER friendly unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VAL).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(count(g.state.player1.groundArena.find(u => u.cardId === MARINE)!, SHIELD)).toBe(1);
  });

  it("Val herself is not offered, and with no other friendly unit there's no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VAL).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
    expect(count(g.state.player1.groundArena[0], SHIELD)).toBe(0);
  });

  it("only friendly units are offered for the When Played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VAL).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
  });

  it("When Defeated: Shields an ENEMY unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, VAL).WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(2, Cards.events.sor.vanquish).FillResourcesForPlayer(2, MARINE, 14).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.groundArena[0].playId], 2);
    await pick(g, [g.state.player2.groundArena[0].playId], 1);
    expect(count(g.state.player2.groundArena[0], SHIELD)).toBe(1);
  });

  it("When Defeated with no enemy unit: nothing to choose", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, VAL).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(prompt(g)).toBeNull();
  });
});
