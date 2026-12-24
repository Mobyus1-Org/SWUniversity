import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_221 In Pursuit", () => {
  it("exhausts a friendly unit to exhaust an enemy", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.inPursuit));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect([g.state.player1.groundArena[0].ready, g.state.player2.groundArena[0].ready]).toEqual([false, false]);
  });
  it("does nothing with no ready friendly unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.inPursuit));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
