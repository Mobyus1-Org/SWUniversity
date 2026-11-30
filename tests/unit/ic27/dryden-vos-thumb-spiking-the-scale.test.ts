import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XP, SHIELD } = F;
const DRYDEN = Cards.units.ic27.drydenVos;

// IC27_014 Dryden Vos — Thumb-Spiking the Scale: 1/4 Ground. "On Attack: You may deal 1 damage to a
// friendly unit. If it survives, give an Experience token to it."
const game = (marineDamage = 0) => load(board().WithGroundUnitForPlayer(1, DRYDEN).WithGroundUnitForPlayer(1, MARINE, true, marineDamage).Build());
type P = { fromPlayIds: string[] };

describe("IC27_014 Dryden Vos", () => {
  it("1 damage to a friendly unit, then an Experience token if it survives", async () => {
    const g = game();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(g.state.player1.groundArena[1].damage).toBe(1);
    expect(F.count(g.state.player1.groundArena[1], XP)).toBe(1);
  });

  it("only FRIENDLY units, himself included", async () => {
    const g = game();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    expect([...(F.prompt(g) as P).fromPlayIds].sort()).toEqual(g.state.player1.groundArena.map(u => u.playId).sort());
  });

  it("if the damage defeats the unit there is no token (the unit is gone)", async () => {
    const g = game(2); // Marine 3/3 with 2 damage dies to the 1
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(g.state.player1.groundArena).toHaveLength(1);
    expect(g.state.player1.groundArena[0].cardId).toBe(DRYDEN);
  });

  it("a Shield absorbs the damage but the unit survives, so it still gets the token", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, DRYDEN).WithGroundUnitForPlayer(1, MARINE, true, 2)
      .WithUpgradesOnGroundUnitForPlayer(1, 1, [F.up(SHIELD, 1)]).Build());
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(F.count(g.state.player1.groundArena[1], XP)).toBe(1);
  });

  it("may be declined: no damage, no token, and the attack still lands", async () => {
    const g = game();
    await F.attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena[1].damage).toBe(0);
    expect(g.state.player2.base.damage).toBe(11);
  });
});
