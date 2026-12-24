import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, yes, ids, searchIdsFor, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_101 Mas Amedda", () => {
  it("may exhaust to search for a unit when you play one", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.twi.masAmedda).WithCardInHandForPlayer(1, MARINE).WithCardInDeckForPlayer(1, BIG));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseDeckSearchAsync(1, searchIdsFor(g, BIG));
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(ids(g.state.player1.hand)).toEqual([BIG]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "TWI_101").WithCardInHandForPlayer(1, "SOR_095").WithCardInDeckForPlayer(1, "SOR_046"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
