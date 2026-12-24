import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_227 Prisoner of War", () => {
  it("captures, and creates 2 Battle Droids for a cheaper victim", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.twi.prisonerOfWar));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena[0].captives).toHaveLength(1);
    expect(g.state.player1.groundArena.filter(u => u.cardId === "TWI_T01")).toHaveLength(2);
  });
});
