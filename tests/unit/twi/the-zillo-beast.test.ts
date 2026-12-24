import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_067 The Zillo Beast", () => {
  it("weakens enemy ground units, and heals 5 at regroup", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.twi.theZilloBeast).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    expect(power(g.state.player2.groundArena[0])).toBe(0);
    g.state.player1.groundArena[0].damage = 6;
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });
});
