import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XWING } = F;
const EVENT = Cards.events.jtl.allWingsReportIn;
const FIGHTER = Cards.units.jtl.resupplyCarrier; // any space unit, plain here

// JTL_122 All Wings Report In: cost 1 Event. "Exhaust up to 2 friendly space units. For each unit
// exhausted this way, create an X-Wing token."
type P = { fromPlayIds: string[]; maxTargets?: number };
const xwings = (g: ReturnType<typeof load>) => g.state.player1.spaceArena.filter(u => u.cardId === XWING).length;
const game = (...ready: boolean[]) => {
  let b = board().WithCardInHandForPlayer(1, EVENT).WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, FIGHTER);
  for (const r of ready) b = b.WithSpaceUnitForPlayer(1, FIGHTER, r);
  return load(b.Build());
};

describe("JTL_122 All Wings Report In", () => {
  it("offers only FRIENDLY SPACE units, up to 2", async () => {
    const g = game(true, true, true);
    await F.playFromHand(g);
    const p = F.prompt(g) as P;
    expect(p.maxTargets).toBe(2);
    expect([...p.fromPlayIds].sort()).toEqual(g.state.player1.spaceArena.map(u => u.playId).sort());
  });

  it("two units exhausted → two X-Wing tokens", async () => {
    const g = game(true, true);
    await F.playFromHand(g);
    await F.pick(g, g.state.player1.spaceArena.map(u => u.playId));
    expect(xwings(g)).toBe(2);
    expect(g.state.player1.spaceArena.filter(u => u.cardId === FIGHTER).every(u => !u.ready)).toBe(true);
  });

  it("one unit → one token", async () => {
    const g = game(true, true);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.spaceArena[0].playId]);
    expect(xwings(g)).toBe(1);
  });

  it("a unit that was ALREADY exhausted is not exhausted 'this way': no token for it", async () => {
    const g = game(false, true);
    await F.playFromHand(g);
    await F.pick(g, g.state.player1.spaceArena.map(u => u.playId));
    expect(xwings(g)).toBe(1);
  });

  it("choosing nothing creates nothing", async () => {
    const g = game(true);
    await F.playFromHand(g);
    await F.pick(g, []);
    expect(xwings(g)).toBe(0);
  });

  it("no friendly space unit: the event does nothing and asks nothing", async () => {
    const g = game();
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
