import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const TANK = Cards.units.hmw.defoliatorTank;
const WEAKNESS = Cards.units.token.weakness;
const DROID = Cards.units.token.battleDroid;            // Droid
const VEHICLE = Cards.units.hmw.coastalCatamarans;     // Vehicle, 8/8 ground

// HMW_248 Defoliator Tank — Villainy, cost 5, 4/6 Ground Vehicle. "Overwhelm / On Attack: If the
// defending unit isn't a Droid or Vehicle, you may pay 2 resources. If you do, give 2 Weakness
// tokens to it."
const game = (defender: string, opts: { resources?: number } = {}) => {
  const b = board().WithGroundUnitForPlayer(1, TANK).WithGroundUnitForPlayer(2, defender);
  const g = load(b.Build());
  if (opts.resources !== undefined) g.state.player1.resources = g.state.player1.resources.slice(0, opts.resources);
  return g;
};
const weak = (u: { upgrades: { cardId: string }[] }) => F.count(u, WEAKNESS);
const readyCount = (g: ReturnType<typeof game>) => g.state.player1.resources.filter(r => r.ready).length;

describe("HMW_248 Defoliator Tank", () => {
  it("pay 2: the defender gets 2 Weakness tokens", async () => {
    const g = game(F.CSF);
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await g.chooseYesAsync(1);
    expect(14 - readyCount(g)).toBe(2);
    // The CSF (3/7) is –2/–2 → 1/5, then takes the Tank's 4 combat damage.
    expect(g.state.player2.groundArena[0].damage).toBe(4);
    expect(weak(g.state.player2.groundArena[0])).toBe(2);
  });

  it("declining pays nothing and gives no tokens", async () => {
    const g = game(F.CSF);
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await g.chooseNoAsync(1);
    expect(readyCount(g)).toBe(14);
    expect(weak(g.state.player2.groundArena[0])).toBe(0);
  });

  it("a Droid defender: no offer at all", async () => {
    const g = game(DROID);
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)?.type).not.toBe("Option");
    expect(readyCount(g)).toBe(14);
  });

  it("a Vehicle defender: no offer at all", async () => {
    const g = game(VEHICLE);
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)?.type).not.toBe("Option");
  });

  it("attacking a base: no offer", async () => {
    const g = game(F.CSF);
    await F.attackBase(g, 0);
    expect(F.prompt(g)).toBeNull();
  });

  it("with fewer than 2 resources there is no offer", async () => {
    const g = game(F.CSF, { resources: 1 });
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)?.type).not.toBe("Option");
  });

  it("Overwhelm: excess damage over a Weakened defender spills to the base", async () => {
    const g = game(MARINE); // 3/3 → –2/–2 = 1/1; Tank deals 4 → 3 excess
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await g.chooseYesAsync(1);
    // The Marine dies to the tokens on their way in or in the combat; either way 4 damage + Overwhelm spill.
    expect(g.state.player2.base.damage).toBeGreaterThan(10);
  });
});
