import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const SOULLESS = Cards.units.ic27.soullessOne;

// IC27_019 Soulless One — Soulless Fun: Vigilance/Villainy, cost 4, 3/5 Space, unique.
//   "When Played: Choose an enemy ground unit. While this unit is in play, the chosen unit gets –3/–0."
const game = () => load(board().WithCardInHandForPlayer(1, SOULLESS).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE)
  .WithSpaceUnitForPlayer(2, F.XWING).Build());
type P = { fromPlayIds: string[] };

describe("IC27_019 Soulless One", () => {
  it("offers only ENEMY GROUND units", async () => {
    const g = game();
    await F.playFromHand(g);
    expect([...(F.prompt(g) as P).fromPlayIds].sort()).toEqual(g.state.player2.groundArena.map(u => u.playId).sort());
  });

  it("the chosen unit gets –3/–0 (CSF 3 → 0; HP untouched)", async () => {
    const g = game();
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(F.power(g.state.player2.groundArena[0])).toBe(0);
    expect(F.hp(g.state.player2.groundArena[0])).toBe(7);
    expect(F.power(g.state.player2.groundArena[1])).toBe(3); // the unchosen Marine
  });

  it("it lasts beyond the phase — a Permanent effect, read live", async () => {
    const g = game();
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[1].playId]);
    const fx = g.state.currentEffects.find(e => e.cardId === "IC27_019")!;
    expect(fx.duration).toBe("Permanent");
  });

  it("when Soulless One leaves play the chosen unit recovers", async () => {
    const g = game();
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[1].playId]);
    expect(F.power(g.state.player2.groundArena[1])).toBe(0);
    g.state.player1.spaceArena.length = 0;
    expect(F.power(g.state.player2.groundArena[1])).toBe(3);
  });

  it("no enemy ground units: no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SOULLESS).WithSpaceUnitForPlayer(2, F.XWING).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
