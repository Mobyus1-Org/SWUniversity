import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, CSF } = F;
const SILENCER = Cards.units.ic27.kylosTieSilencer;
const SACRIFICE = Cards.events.ash.recklessSacrifice; // "Discard a unit from your hand. Deal 5 damage…"

// IC27_063 Kylo's TIE Silencer — Follow My Lead: cost 4, 4/4 Space, unique.
//   "Restore 1"
//   "When this unit is discarded from your hand: For this phase, you may play it from your discard
//    pile (paying its cost)."
const ready = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => r.ready).length;
const inDiscard = (g: ReturnType<typeof load>) => g.state.player1.discard.find(c => c.cardId === SILENCER);

/** Plays Reckless Sacrifice and discards the Silencer (hand index 0 once the event has left it). */
async function discardedFromHand() {
  // Vader (Aggression/Villainy) + a green base (Command): the Silencer prints Command/Villainy, so no penalty.
  const g = load(board(Cards.leaders.sor.darthVader).MyBase(Cards.bases.common.green30HP, 10).WithCardInHandForPlayer(1, SACRIFICE).WithCardInHandForPlayer(1, SILENCER)
    .WithGroundUnitForPlayer(2, CSF).Build());
  await g.playCardFromHandAsync(1, 0);
  await g.chooseCardFromHandAsync(1, 0);
  await g.chooseGroundUnitAsync(2, 0);
  await g.dispatchAsync(2, "pass-action", {});
  return g;
}

describe("IC27_063 Kylo's TIE Silencer", () => {
  it("Restore 1: attacking heals 1 from your base", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SILENCER).Build());
    await F.attackBase(g, 0, "space");
    expect(g.state.player1.base.damage).toBe(9);
  });

  it("discarded from hand: it can be played from the discard, paying its cost of 4", async () => {
    const g = await discardedFromHand();
    expect(inDiscard(g)).toBeDefined();
    const before = ready(g);
    await g.dispatchAsync(1, "play-card", { cardId: SILENCER, fromZone: "Discard", playId: inDiscard(g)!.playId });
    expect(g.state.player1.spaceArena.map(u => u.cardId)).toEqual([SILENCER]);
    expect(inDiscard(g)).toBeUndefined();
    expect(before - ready(g)).toBe(4);
  });

  it("control: a Silencer defeated in play gets no such permission", async () => {
    const g = load(board().WithCardInDiscardForPlayer(1, SILENCER).Build());
    await g.dispatchAsync(1, "play-card", { cardId: SILENCER, fromZone: "Discard", playId: inDiscard(g)!.playId });
    expect(g.state.player1.spaceArena).toHaveLength(0);
  });

  it("the permission lasts only this phase", async () => {
    const g = await discardedFromHand();
    expect(g.state.roundState.discardPlayGrants.some(x => x.source === "IC27_063")).toBe(true);
    g.state.roundState.discardPlayGrants.length = 0; // roundState rebuild at the next phase
    await g.dispatchAsync(1, "play-card", { cardId: SILENCER, fromZone: "Discard", playId: inDiscard(g)!.playId });
    expect(g.state.player1.spaceArena).toHaveLength(0);
  });
});
