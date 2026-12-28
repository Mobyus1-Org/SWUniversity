import { describe, it, expect, vi, afterEach } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
afterEach(() => { vi.restoreAllMocks(); });


const C = Cards.events.hmw.dontTouchAnything;

// HMW_217 Don't Touch Anything: "Deal 3 damage to a random enemy unit."
describe("HMW_217 Don't Touch Anything", () => {
  it("deals 3 damage to the only enemy unit, defeating a 3-HP unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    expect(units(g, 2)).toHaveLength(0);
    expect(me(g).discard.map(c => c.cardId)).toContain(C);
  });

  it("picks the victim at random among enemy units, never a friendly one", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const tough = Cards.units.sor.consularSecurityForce; // 3/7
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, tough));
    await g.playCardFromHandAsync(1, 0);
    expect(units(g, 1)[0].damage).toBe(0);
    expect(units(g, 2)[0].damage).toBe(0);
    expect(units(g, 2)[1].damage).toBe(3);
  });

  it("does nothing with no enemy unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    expect(units(g, 1)[0].damage).toBe(0);
  });
});
