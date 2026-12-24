import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_238 Merciless Contest", () => {
  it("defeats one chosen non-leader unit per player", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.twi.mercilessContest));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player1.groundArena)).toEqual([BIG]);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
  });
});
