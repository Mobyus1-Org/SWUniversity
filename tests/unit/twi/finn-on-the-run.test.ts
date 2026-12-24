import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_053 Finn", () => {
  it("protects a unique unit from 1 damage for the phase", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.twi.finn).WithGroundUnitForPlayer(2, BIG, true).WithActivePlayer(1));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await attack(g, 2, g.state.player2.groundArena[0].playId, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
  });
});
