import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, MARINE, CSF } = F;
const ILLUSION = Cards.events.ic27.forceIllusion;

const sentinel = (u: { cardId: string; playId: string; controller: 1 | 2 }) => HasSentinel(u.cardId, u.playId, u.controller);

// IC27_177 Force Illusion (reprint of LOF_223): "Exhaust an enemy unit. A friendly unit gains Sentinel for this phase."
describe("IC27_177 Force Illusion", () => {
  it("exhausts the chosen enemy unit, then gives the chosen friendly unit Sentinel", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ILLUSION)
      .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(sentinel(g.state.player1.groundArena[1])).toBe(true);
    expect(sentinel(g.state.player1.groundArena[0])).toBe(false); // control: the other friendly unit
  });

  it("with no enemy unit, still gives a friendly unit Sentinel", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ILLUSION).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(sentinel(g.state.player1.groundArena[0])).toBe(true);
  });
});
