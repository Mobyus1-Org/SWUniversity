import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("SEC_042 Cassian Andor", () => {
  const CASSIAN = Cards.units.sec.cassianAndor; // 2/2
  it("gives the attacker -2/-0 while defending", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CASSIAN));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });
  it("prevents 2 damage from an enemy card ability", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.punishingOne).WithGroundUnitForPlayer(2, CASSIAN));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
  it("does not prevent a friendly ability", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.punishingOne).WithGroundUnitForPlayer(1, CASSIAN));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });
});
