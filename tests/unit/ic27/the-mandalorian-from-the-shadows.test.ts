import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, CSF, MARINE, SHIELD } = F;
const MANDO = Cards.units.ic27.theMandalorianShadows;

// IC27_157 The Mandalorian — From the Shadows: Cunning/Vigilance... cost 4, 5/3 Ground, unique.
//   "Shielded"
//   "On Attack: If the defending unit is exhausted, it gets –4/–0 for this attack."
// Defender's counter-damage is the visible effect: CSF is 3 power, so –4 floors it to 0.
const attack = async (defenderReady: boolean) => {
  const g = load(board().WithGroundUnitForPlayer(1, MANDO).WithGroundUnitForPlayer(2, CSF, defenderReady).Build());
  await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
  return g;
};

describe("IC27_157 The Mandalorian", () => {
  it("Shielded: playing him gives him a Shield token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, MANDO).Build());
    await F.playFromHand(g);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("an EXHAUSTED defender gets –4/–0: it deals no counter-damage", async () => {
    const g = await attack(false);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
    expect(g.state.player2.groundArena[0].damage).toBe(5);
  });

  it("control: a READY defender deals its full 3 counter-damage (he has 3 HP and no Shield here)", async () => {
    const g = await attack(true);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("the –4/–0 lasts only for this attack", async () => {
    const g = await attack(false);
    expect(F.power(g.state.player2.groundArena[0])).toBe(3);
  });

  it("a partially-weaker exhausted defender: a 3-power Marine still floors at 0", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MANDO).WithGroundUnitForPlayer(2, MARINE, false).Build());
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });

  it("attacking a base: no defending unit, no prompt, normal damage", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MANDO).Build());
    await F.attackBase(g, 0);
    expect(g.state.player2.base.damage).toBe(15);
    expect(F.prompt(g)).toBeNull();
  });
});
