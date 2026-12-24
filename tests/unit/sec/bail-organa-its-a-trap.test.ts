import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, ids, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_198 Bail Organa", () => {
  it("may discard a card for a Spy on attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.bailOrgana).WithCardInHandForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    expect(ids(g.state.player1.groundArena)).toContain("SEC_T01");
    expect(g.state.player2.base.damage).toBe(2);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SEC_198").WithCardInHandForPlayer(1, "SOR_095"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.hand).toHaveLength(1);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
