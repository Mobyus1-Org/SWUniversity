import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, XP } = F;
const TRI = Cards.units.hmw.frenziedTriFighters;
const CHEAP = Cards.upgrades.hmw.enraged;          // cost 2
const PRICEY = Cards.upgrades.hmw.twilekKalikori;  // cost 4

// HMW_249 Frenzied Tri-Fighters — Villainy, cost 5, 5/3 Space. "When Played: You may defeat an
// upgrade that costs 3 or less." Any upgrade, either side; tokens cost nothing so they qualify.
const game = (...ups: [string, 1 | 2][]) => {
  let b = board(Cards.leaders.sor.darthVader).WithCardInHandForPlayer(1, TRI)
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF);
  for (const [u, side] of ups) b = b.WithUpgradesOnGroundUnitForPlayer(side, 0, [F.up(u, side)]);
  return load(b.Build());
};
type P = { fromPlayIds: string[] };

describe("HMW_249 Frenzied Tri-Fighters", () => {
  it("defeats a cheap upgrade on an enemy unit", async () => {
    const g = game([CHEAP, 2]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].upgrades[0].playId]);
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(0);
  });

  it("may also hit a friendly upgrade, and a token counts (cost 0)", async () => {
    const g = game([XP, 1]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].upgrades[0].playId]);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
  });

  it("an upgrade costing 4 is NOT offered; the cheap one is", async () => {
    const g = game([PRICEY, 2], [CHEAP, 1]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    const p = F.prompt(g) as P;
    expect(p.fromPlayIds).toEqual([g.state.player1.groundArena[0].upgrades[0].playId]);
  });

  it("only expensive upgrades around: no offer", async () => {
    const g = game([PRICEY, 2]);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(1);
  });

  it("may be declined", async () => {
    const g = game([CHEAP, 2]);
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(1);
  });
});
