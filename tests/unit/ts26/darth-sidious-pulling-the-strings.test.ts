import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, ids, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TS26_13 Darth Sidious", () => {
  it("gives other Separatists +1/+0 and makes a Droid when a non-token unit dies", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, 'TS26_13').WithGroundUnitForPlayer(1, 'TWI_083').WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG));
    expect(power(g.state.player1.groundArena[1])).toBe(5);
    await attack(g, 1, g.state.player1.groundArena[2].playId, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player1.groundArena).filter(c => c === "TWI_T01")).toHaveLength(1);
  });
});
