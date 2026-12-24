import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_136 Arihnda Pryce", () => {
  it("may defeat another friendly unit to hit each enemy base for 4", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.arihndaPryce, true, 3).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG, true));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(4);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
