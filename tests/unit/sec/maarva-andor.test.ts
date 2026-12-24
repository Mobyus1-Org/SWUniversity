import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_252 Maarva Andor", () => {
  it("gives each friendly Rebel unit Experience when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.maarvaAndor, true, 3).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, Cards.units.sec.belovedOrator).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena.map(u => u.upgrades.length)).toEqual([1, 0]);
  });
});
