import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, yes, ids, searchIdsFor, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("TWI_146 Steela Gerrera", () => {
  it("may take 2 damage to search for a Tactic card", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.twi.steelaGerrera).WithCardInDeckForPlayer(1, 'SEC_229').WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseDeckSearchAsync(1, searchIdsFor(g, "SEC_229"));
    expect(g.state.player1.base.damage).toBe(2);
    expect(ids(g.state.player1.hand)).toEqual(["SEC_229"]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, "TWI_146").WithCardInDeckForPlayer(1, "SEC_229"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.base.damage).toBe(0);
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
