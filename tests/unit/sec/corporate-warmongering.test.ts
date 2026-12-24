import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("SEC_091 Corporate Warmongering", () => {
  it("gives one unit +3/+3 and the other friendlies +1/+1", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.sec.corporateWarmongering));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena.map(u => [power(u), hp(u)])).toEqual([[6, 6], [4, 8]]);
    expect(power(g.state.player2.groundArena[0])).toBe(3);
  });
});
