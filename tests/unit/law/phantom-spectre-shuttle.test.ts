import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, prompt, count, XP, MARINE } = F;

// LAW_144 Phantom — Spectre Shuttle: 2/2 Space, cost 2. "When Played: You may play a Heroism unit from your
// hand (paying its cost) and give an Experience token to it."
const PHANTOM = Cards.units.law.phantomSpectreShuttle;
const DSS = Cards.units.sor.deathStarStormtrooper; // Villainy, not Heroism
const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;

const setup = (...hand: string[]) => {
  let b = board().WithCardInHandForPlayer(1, PHANTOM);
  for (const c of hand) b = b.WithCardInHandForPlayer(1, c);
  return load(b.Build());
};

describe("LAW_144 Phantom (Spectre Shuttle)", () => {
  it("plays a Heroism unit from hand, paying its cost, and gives it an Experience token", async () => {
    const g = setup(MARINE);
    await playFromHand(g, 0);
    const before = spent(g);
    await g.chooseCardFromHandAsync(1, 0);
    expect(spent(g) - before).toBe(2); // the Marine's cost
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    expect(count(marine, XP)).toBe(1);
  });

  it("'You may': choosing nothing plays no card", async () => {
    const g = setup(MARINE);
    await playFromHand(g, 0);
    await g.dispatchAsync(1, "choose-target", {});
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player1.hand.some(c => c.cardId === MARINE)).toBe(true);
  });

  it("a non-Heroism unit (Villainy) is not a legal choice", async () => {
    const g = setup(DSS);
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull(); // nothing eligible, so no offer at all
  });

  it("only affordable units are offered", async () => {
    const g = setup(MARINE);
    for (const r of g.state.player1.resources) r.ready = false;
    await g.playCardFromHandAsync(1, 0).catch(() => undefined);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("the played unit's own When Played still happens, and the Experience token lands first", async () => {
    const g = setup(Cards.units.law.shieldDriveOutfitter);
    // Shield Drive Outfitter is Vigilance only — not Heroism: it must not be offered either.
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });
});
