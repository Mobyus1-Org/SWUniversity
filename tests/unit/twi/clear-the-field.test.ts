import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_199 Clear the Field", () => {
  it("returns a cheap unit and every enemy copy of it", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.clearTheField));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.groundArena[2].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
    expect(ids(g.state.player2.hand)).toEqual([MARINE, MARINE]);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
