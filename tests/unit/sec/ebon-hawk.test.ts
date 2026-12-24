import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_219 Ebon Hawk", () => {
  it("gets +2/+0 by disclosing Heroism", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.ebonHawk).WithCardInHandForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await g.chooseOptionAsync(1, "heroism");
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player2.base.damage).toBe(5);
  });
  it("may skip", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.ebonHawk).WithCardInHandForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await g.chooseOptionAsync(1, "none");
    expect(g.state.player2.base.damage).toBe(3);
  });
});
