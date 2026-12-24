import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, yes, no, ids } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_222 Political Pressure", () => {
  it("creates 2 Battle Droids if the opponent keeps their cards", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.politicalPressure).WithCardInHandForPlayer(2, BIG));
    await g.playCardFromHandAsync(1, 0);
    await no(g, 2);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T01", "TWI_T01"]);
    expect(g.state.player2.hand).toHaveLength(1);
  });
  it("creates none if they discard", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.politicalPressure).WithCardInHandForPlayer(2, BIG));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 2);
    expect(g.state.player2.hand).toHaveLength(0);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
  it("creates them when they have no card", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.politicalPressure));
    await g.playCardFromHandAsync(1, 0);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T01", "TWI_T01"]);
  });
});
