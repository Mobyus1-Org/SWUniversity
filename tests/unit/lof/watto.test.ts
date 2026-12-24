import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, no, ids, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const XP = Cards.upgrades.token.experience;

describe("LOF_065 Watto", () => {
  it("lets the opponent give you an Experience token", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.watto).WithGroundUnitForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 2);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(upgradeIds(g.state.player1.groundArena[1])).toEqual([XP]);
  });
  it("or a card", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.watto).WithCardInDeckForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await no(g, 2);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(g.state.player2.base.damage).toBe(1);
  });
});
