import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_263 Assassin Probe", () => {
  it("damages each exhausted enemy ground unit when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.assassinProbe, true, 3).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE, false).WithGroundUnitForPlayer(2, BIG, false));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual([5, 1, 1]); // 4 + the Krennic leader on damaged units
  });
});
