import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_042 Barriss Offee", () => {
  it("gives friendly units healed this phase +1/+0", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.twi.barrissOffee).WithGroundUnitForPlayer(1, BIG, true, 4).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.sec.reliefRequest));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(power(g.state.player1.groundArena[1])).toBe(5);
    expect(power(g.state.player1.groundArena[2])).toBe(3);
  });
});
