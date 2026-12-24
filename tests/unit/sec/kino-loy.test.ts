import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_114 Kino Loy", () => {
  it("gets +1/+0 per other exhausted friendly unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.kinoLoy, false).WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG, false));
    expect(power(g.state.player1.groundArena[0])).toBe(2);
  });
});
