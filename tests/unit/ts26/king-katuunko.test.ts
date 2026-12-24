import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("TS26_16 King Katuunko", () => {
  it("gives all units Restore 1 for the phase", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).TheirBase(Cards.bases.common.green30HP, 5).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.units.ts26.kingKatuunko));
    await g.playCardFromHandAsync(1, 0);
    await attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(4);
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(7);
  });
});
