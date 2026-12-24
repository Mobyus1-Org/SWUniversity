import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_168 Old Access Codes", () => {
  it("draws if an opponent controls more units", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, BIG).WithCardInDeckForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.upgrades.twi.oldAccessCodes));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.hand).toHaveLength(1);
  });
  it("draws nothing otherwise", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.upgrades.twi.oldAccessCodes));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
