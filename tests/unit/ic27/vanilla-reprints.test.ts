import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;

// IC27_051 Munificent Frigate, IC27_061 Knight of Ren, IC27_171 Swoop Racer — text-less reprints.
// Nothing to wire; these confirm each plays into the right arena with its printed stats.
describe("IC27 vanilla reprints", () => {
  it("Munificent Frigate (IC27_051) — 4/7 Space", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.ic27.munificentFrigate).Build());
    await F.playFromHand(g);
    expect(g.state.player1.spaceArena).toHaveLength(1);
    expect(F.power(g.state.player1.spaceArena[0])).toBe(4);
    expect(F.hp(g.state.player1.spaceArena[0])).toBe(7);
    expect(F.prompt(g)).toBeNull();
  });
  it("Knight of Ren (IC27_061) — 4/4 Ground", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.ic27.knightOfRen).Build());
    await F.playFromHand(g);
    expect(F.power(g.state.player1.groundArena[0])).toBe(4);
    expect(F.hp(g.state.player1.groundArena[0])).toBe(4);
    expect(F.prompt(g)).toBeNull();
  });
  it("Swoop Racer (IC27_171) — 4/3 Ground", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.ic27.swoopRacer).Build());
    await F.playFromHand(g);
    expect(F.power(g.state.player1.groundArena[0])).toBe(4);
    expect(F.hp(g.state.player1.groundArena[0])).toBe(3);
    expect(F.prompt(g)).toBeNull();
  });
});
