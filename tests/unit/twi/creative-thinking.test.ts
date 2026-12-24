import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, ids } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_200 Creative Thinking", () => {
  it("exhausts a non-unique unit and creates a Clone Trooper", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, Cards.units.ts26.yoda).WithCardInHandForPlayer(1, Cards.events.twi.creativeThinking));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T02"]);
  });
});
