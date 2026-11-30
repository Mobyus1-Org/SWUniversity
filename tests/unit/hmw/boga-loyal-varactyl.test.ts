import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { DiscardPlayPermission, DiscardPlayableCards } from "@/server/engine/card-playability";
const { load, MARINE, CSF } = F;
const BOGA = Cards.units.hmw.boga;
const VICTOR = Cards.units.hmw.victorSquadron; // a Vehicle unit

// HMW_122 Boga — Loyal Varactyl: Command/Heroism, cost 6, 6/6 Ground, unique.
//   "When Played/When Defeated: Choose a non-vehicle unit in your discard pile not named Boga.
//    For this phase, you may play that unit from your discard pile. It costs 1 resource less."
// Luke (Vigilance/Heroism) + a green (Command) base cover Command/Heroism, so costs are exact.
function base() {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.green30HP).MyLeader(Cards.leaders.sor.lukeSkywalker)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 12);
}
type P = { type: string; fromPlayIds?: string[]; eligiblePlayIds?: string[] };
const eligible = (g: ReturnType<typeof load>) => {
  const p = F.prompt(g) as unknown as P;
  return p?.eligiblePlayIds ?? p?.fromPlayIds ?? [];
};
const inDiscard = (g: ReturnType<typeof load>, cardId: string) => g.state.player1.discard.filter(c => c.cardId === cardId);

describe("HMW_122 Boga — When Played", () => {
  const play = async () => {
    const g = load(base().WithCardInHandForPlayer(1, BOGA)
      .WithCardInDiscardForPlayer(1, MARINE).WithCardInDiscardForPlayer(1, VICTOR).WithCardInDiscardForPlayer(1, BOGA).Build());
    await F.playFromHand(g);
    return g;
  };

  it("offers only NON-VEHICLE units not named Boga", async () => {
    const g = await play();
    const ids = eligible(g);
    expect(ids).toEqual(inDiscard(g, MARINE).map(c => c.playId));
    expect(ids).not.toContain(inDiscard(g, VICTOR)[0].playId);
    expect(ids).not.toContain(inDiscard(g, BOGA)[0].playId);
  });

  it("the chosen unit becomes playable from the discard for 1 LESS (Marine: 2 → 1)", async () => {
    const g = await play();
    const marine = inDiscard(g, MARINE)[0];
    await F.pick(g, [marine.playId]);
    expect(DiscardPlayPermission(g.state, 1, marine.playId)).toEqual({ free: false, discount: 1 });
    expect(DiscardPlayableCards(g.state, 1).find(c => c.playId === marine.playId)?.cost).toBe(1);
  });

  it("actually playing it pays 1 less", async () => {
    const g = await play();
    const marine = inDiscard(g, MARINE)[0];
    await F.pick(g, [marine.playId]);
    await g.dispatchAsync(2, "pass-action", {});
    const exhaustedBefore = g.state.player1.resources.filter(r => !r.ready).length;
    await g.dispatchAsync(1, "play-card", { cardId: MARINE, fromZone: "Discard", playId: marine.playId });
    expect(g.state.player1.groundArena.some(u => u.cardId === MARINE)).toBe(true);
    expect(g.state.player1.resources.filter(r => !r.ready).length - exhaustedBefore).toBe(1);
    expect(inDiscard(g, MARINE)).toHaveLength(0);
  });

  it("control: an ungranted card in the discard cannot be played", async () => {
    const g = await play();
    const vic = inDiscard(g, VICTOR)[0];
    expect(DiscardPlayPermission(g.state, 1, vic.playId)).toBeNull();
  });

  it("the grant is for THIS phase only", async () => {
    const g = await play();
    await F.pick(g, [inDiscard(g, MARINE)[0].playId]);
    expect(g.state.roundState.discardPlayGrants.filter(x => x.source === "HMW_122")).toHaveLength(1);
  });

  it("with only vehicles / Bogas in the discard there is nothing to choose", async () => {
    const g = load(base().WithCardInHandForPlayer(1, BOGA).WithCardInDiscardForPlayer(1, VICTOR).WithCardInDiscardForPlayer(1, BOGA).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("a 1-cost unit played for 1 less is free (never below 0)", async () => {
    const g = load(base().WithCardInHandForPlayer(1, BOGA).WithCardInDiscardForPlayer(1, Cards.units.hmw.childOfDathomir).Build());
    await F.playFromHand(g);
    const child = inDiscard(g, Cards.units.hmw.childOfDathomir)[0];
    await F.pick(g, [child.playId]);
    expect(DiscardPlayableCards(g.state, 1).find(c => c.playId === child.playId)?.cost).toBe(0);
  });
});

describe("HMW_122 Boga — When Defeated", () => {
  it("fires when she is defeated, and her own copy in the discard is excluded by name", async () => {
    const g = load(base().WithGroundUnitForPlayer(1, BOGA, true, 5).WithGroundUnitForPlayer(2, CSF)
      .WithCardInDiscardForPlayer(1, MARINE).Build());
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    // Boga (6 HP, 5 damage) dies to the CSF's 3 counter-damage.
    expect(g.state.player1.groundArena).toHaveLength(0);
    const ids = eligible(g);
    expect(ids).toEqual(inDiscard(g, MARINE).map(c => c.playId));
    await F.pick(g, [ids[0]]);
    expect(DiscardPlayPermission(g.state, 1, ids[0])).toEqual({ free: false, discount: 1 });
  });
});
