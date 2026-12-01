import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { LOF_211_UNATTACKABLE } from "@/server/engine/core-functions";
const { board, load, playFromHand, pick, prompt, MARINE, CSF } = F;

// LAW_185 Ben Solo — Facing the Light: 8/8 Ground, cost 9. "Hidden. When Played/When Defeated: Ready another
// friendly unit. It can't be attacked this phase."
const BEN = Cards.units.law.benSoloFacingTheLight;
const unattackable = (g: ReturnType<typeof load>, playId: string) =>
  g.state.currentEffects.some(e => e.cardId === LOF_211_UNATTACKABLE && e.targetPlayId === playId);

describe("LAW_185 Ben Solo (Facing the Light)", () => {
  it("When Played: readies another friendly unit and it can't be attacked this phase", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BEN).WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.player1.groundArena[0].ready = false;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    expect(marine.ready).toBe(true);
    expect(unattackable(g, marine.playId)).toBe(true);
  });

  it("'another': Ben himself is not offered, and with no other friendly unit there's no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BEN).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("only FRIENDLY units are offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BEN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
  });

  it("When Defeated: the same, for a friendly unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BEN).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    g.state.player1.groundArena[1].ready = false;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(unattackable(g, g.state.player1.groundArena[0].playId)).toBe(true);
  });

  it("the protection is a phase effect, not permanent", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BEN).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(g.state.currentEffects.some(e => e.cardId === LOF_211_UNATTACKABLE && e.duration === "Phase")).toBe(true);
  });

  it("Hidden is registered", () => {
    expect(HasHidden(BEN)).toBe(true);
  });
});
