import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, pick, prompt, power, hp, MARINE, CSF } = F;

// LAW_031 Bossk — Join Our Merry Band: 3/5 Ground, cost 4.
// "On Attack: Give a unit +1/+1 for this phase. You may give a unit –1/–1 for this phase."
const BOSSK = Cards.units.law.bosskJoinOurMerryBand;

function game() {
  return load(board()
    .WithGroundUnitForPlayer(1, BOSSK)
    .WithGroundUnitForPlayer(1, MARINE)
    .WithGroundUnitForPlayer(2, CSF)
    .Build());
}
const mine = (g: ReturnType<typeof game>, i: number) => g.state.player1.groundArena[i];

describe("LAW_031 Bossk (Join Our Merry Band)", () => {
  it("gives the chosen unit +1/+1 for the phase", async () => {
    const g = game();
    await attackBase(g, 0);
    await pick(g, [mine(g, 1).playId]); // the Marine, a different unit than Bossk
    expect(power(mine(g, 1))).toBe(4);
    expect(hp(mine(g, 1))).toBe(4);
    await g.chooseNoAsync(1); // skip the –1/–1
  });

  it("may also give a unit –1/–1 — the enemy unit here", async () => {
    const g = game();
    await attackBase(g, 0);
    await pick(g, [mine(g, 0).playId]); // +1/+1 on Bossk himself
    await g.chooseYesAsync(1);
    const csf = g.state.player2.groundArena[0];
    await pick(g, [csf.playId]);
    expect(power(g.state.player2.groundArena[0])).toBe(2);
    expect(hp(g.state.player2.groundArena[0])).toBe(6);
  });

  it("declining the –1/–1 changes nothing else", async () => {
    const g = game();
    await attackBase(g, 0);
    await pick(g, [mine(g, 1).playId]);
    await g.chooseNoAsync(1);
    expect(power(g.state.player2.groundArena[0])).toBe(3);
    expect(prompt(g)).toBeNull();
  });

  it("the same unit may get both: +1/+1 then –1/–1 nets out", async () => {
    const g = game();
    await attackBase(g, 0);
    await pick(g, [mine(g, 1).playId]);
    await g.chooseYesAsync(1);
    await pick(g, [mine(g, 1).playId]);
    expect(power(mine(g, 1))).toBe(3);
    expect(hp(mine(g, 1))).toBe(3);
  });

  it("the –1/–1 can finish off a unit whose damage now meets its HP", async () => {
    const g = load(board()
      .WithGroundUnitForPlayer(1, BOSSK)
      .WithGroundUnitForPlayer(2, MARINE)
      .Build());
    g.state.player2.groundArena[0].damage = 2; // 3 HP, 2 damage
    await attackBase(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
