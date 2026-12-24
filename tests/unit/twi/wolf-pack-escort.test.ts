import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, ids, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("TWI_191 Wolf Pack Escort", () => {
  it("may return a friendly non-leader, non-Vehicle unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(1, Cards.units.sor.allianceXWing).WithCardInHandForPlayer(1, Cards.units.twi.wolfPackEscort));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "TWI_191"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
