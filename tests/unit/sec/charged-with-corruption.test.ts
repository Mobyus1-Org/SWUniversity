import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_127 Charged with Corruption", () => {
  it("discloses CommandCommand to capture", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.sec.chargedWithCorruption).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].captives).toHaveLength(1);
  });
  it("may decline", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.sec.chargedWithCorruption).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });
});
