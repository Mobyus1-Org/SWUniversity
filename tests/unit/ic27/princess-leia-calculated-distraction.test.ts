import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, XWING } = F;
const LEIA = Cards.units.ic27.princessLeiaDistraction;
type P = { fromPlayIds: string[]; maxTargets?: number };

// IC27_159 Princess Leia — Calculated Distraction: cost 5, 5/5 Ground, unique.
//   "When Played/On Attack: Exhaust up to 2 units in the same arena with combined cost 4 or less."
// Unqualified "units": either side. Cost is printed cost. Marine 2, CSF 4, X-Wing token 0 (space).
const played = async () => {
  const g = load(board().WithCardInHandForPlayer(1, LEIA)
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF)
    .WithSpaceUnitForPlayer(2, XWING).Build());
  await F.playFromHand(g);
  return g;
};
const ids = (g: Awaited<ReturnType<typeof played>>) => ({
  myMarine: g.state.player1.groundArena[0].playId,
  theirMarine: g.state.player2.groundArena[0].playId,
  csf: g.state.player2.groundArena[1].playId,
  xwing: g.state.player2.spaceArena[0].playId,
  leia: g.state.player1.groundArena[1].playId,
});

describe("IC27_159 Princess Leia — When Played", () => {
  it("offers units costing 4 or less (not herself, cost 5), friendly or enemy, up to 2", async () => {
    const g = await played();
    const p = F.prompt(g) as P;
    expect(p.maxTargets).toBe(2);
    expect([...p.fromPlayIds].sort()).toEqual([ids(g).myMarine, ids(g).theirMarine, ids(g).csf, ids(g).xwing].sort());
  });

  it("two Marines (2 + 2 = 4) in the same arena are exhausted", async () => {
    const g = await played();
    const i = ids(g);
    await F.pick(g, [i.myMarine, i.theirMarine]);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player2.groundArena[1].ready).toBe(true); // CSF untouched
  });

  it("combined cost over 4 is refused (Marine 2 + CSF 4 = 6)", async () => {
    const g = await played();
    const i = ids(g);
    await F.pick(g, [i.myMarine, i.csf]);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player2.groundArena[1].ready).toBe(true);
  });

  it("units in DIFFERENT arenas are refused (Marine + X-Wing token)", async () => {
    const g = await played();
    const i = ids(g);
    await F.pick(g, [i.myMarine, i.xwing]);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });

  it("one unit alone is fine (CSF, exactly 4)", async () => {
    const g = await played();
    await F.pick(g, [ids(g).csf]);
    expect(g.state.player2.groundArena[1].ready).toBe(false);
  });

  it("choosing nothing is legal", async () => {
    const g = await played();
    await F.pick(g, []);
    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
    expect(g.state.player2.groundArena.every(u => u.ready)).toBe(true);
  });
});

describe("IC27_159 Princess Leia — On Attack", () => {
  it("exhausts up to 2 on attack too, and the attack still resolves", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, LEIA).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackBase(g, 0);
    const [a, b] = g.state.player2.groundArena.map(u => u.playId);
    await F.pick(g, [a, b]);
    expect(g.state.player2.groundArena.every(u => !u.ready)).toBe(true);
    expect(g.state.player2.base.damage).toBe(15);
  });
});
