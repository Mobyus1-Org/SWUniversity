import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_151 Resolute", () => {
  it("is cheaper for a damaged base and hits every copy", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.units.twi.resolute));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual([2, 2, 0]);
  });
});
