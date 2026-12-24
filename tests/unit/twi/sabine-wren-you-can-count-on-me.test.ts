import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_195 Sabine Wren", () => {
  it("can't be attacked while exhausted", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, 'TWI_195', false).WithGroundUnitForPlayer(2, BIG));
    await g.attackWithGroundUnitAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.groundArena[0].playId);
  });
  it("may discard from your deck to deal 2 to a ground unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, 'TWI_195').WithGroundUnitForPlayer(2, BIG).WithCardInDeckForPlayer(1, 'SOR_128'));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "TWI_195").WithGroundUnitForPlayer(2, "SOR_046").WithCardInDeckForPlayer(1, "SOR_128"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.deck).toHaveLength(1);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual(g.state.player2.groundArena.map(() => 0));
  });
});
