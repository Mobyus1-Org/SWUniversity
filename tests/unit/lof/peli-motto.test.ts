import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const XP = Cards.upgrades.token.experience;

describe("LOF_258 Peli Motto", () => {
  it("gives a friendly Vehicle or Droid unit Experience on attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.peliMotto).WithSpaceUnitForPlayer(1, Cards.units.sor.allianceXWing).WithGroundUnitForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.spaceArena[0].playId]);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    expect(upgradeIds(g.state.player1.spaceArena[0])).toEqual([XP]);
  });
});
