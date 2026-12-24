import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_165 Academy Disciplinarian", () => {
  it("may damage and ready a friendly unit with 2 or less power", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.kinoLoy, false).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.sec.academyDisciplinarian));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect([g.state.player1.groundArena[0].damage, g.state.player1.groundArena[0].ready]).toEqual([1, true]);
  });
});
