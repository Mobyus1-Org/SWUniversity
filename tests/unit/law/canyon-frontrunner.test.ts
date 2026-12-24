import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, power, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LAW_228 Canyon Frontrunner", () => {
  it("may give -2/-0 while it is the only attacker", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.canyonFrontrunner).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(power(g.state.player2.groundArena[0])).toBe(1);
  });
  it("offers nothing after another attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.canyonFrontrunner).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    await g.dispatchAsync(2, "pass-action", {});
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(prompt(g)).toBeFalsy();
    expect(g.state.player2.base.damage).toBe(6);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LAW_228").WithGroundUnitForPlayer(2, "SOR_046"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(power(g.state.player2.groundArena[0])).toBe(3);
    expect(g.state.player2.base.damage).toBe(3);
  });
});
