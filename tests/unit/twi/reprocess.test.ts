import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_088 Reprocess", () => {
  it("bottoms chosen units and creates that many Battle Droids", async () => {
    const g = load(board().WithCardInDiscardForPlayer(1, MARINE).WithCardInDiscardForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.events.twi.reprocess));
    await g.playCardFromHandAsync(1, 0);
    const chosen = g.state.player1.discard.filter(c => c.cardId !== Cards.events.twi.reprocess).map(c => c.playId);
    await pick(g, 1, ...chosen);
    expect(g.state.player1.deck).toHaveLength(2);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T01", "TWI_T01"]);
  });
});
