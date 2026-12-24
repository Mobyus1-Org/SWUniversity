import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_177 Time of Crisis", () => {
  it("each player saves one unit and every other unit takes 3", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.timeOfCrisis));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual([0, 0]); // nothing until both chose
    await pick(g, 2, g.state.player2.groundArena[1].playId);
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual([3, 0]);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual([3, 0]);
  });
  it("skips the choice for a player with no units", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.timeOfCrisis));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
  });
});
