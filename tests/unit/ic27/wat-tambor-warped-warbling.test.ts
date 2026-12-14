import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, MARINE } = F;
const WAT = Cards.units.ic27.watTambor;

// IC27_143 Wat Tambor — Warped Warbling (4/2 Ground, cost 3): Sentinel.
// "When Played: You may attack with a unit."
describe("IC27_143 Wat Tambor (Warped Warbling)", () => {
  it("has Sentinel", () => {
    const g = load(board().WithGroundUnitForPlayer(1, WAT).Build());
    const wat = g.state.player1.groundArena[0];
    expect(HasSentinel(wat.cardId, wat.playId, 1)).toBe(true);
  });

  it("When Played: may attack with a ready unit (accept)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, WAT).WithGroundUnitForPlayer(1, MARINE).Build());
    const before = g.state.player2.base.damage;
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage - before).toBe(3);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("decline: nothing attacks", async () => {
    const g = load(board().WithCardInHandForPlayer(1, WAT).WithGroundUnitForPlayer(1, MARINE).Build());
    const before = g.state.player2.base.damage;
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1);
    expect(g.state.player2.base.damage).toBe(before);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });

  it("with no ready unit to attack with, nothing is offered (Wat enters exhausted)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, WAT).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
