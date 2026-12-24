import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const XP = Cards.upgrades.token.experience;

describe("LOF_046 Ezra Bridger", () => {
  it("may give another Spectre or Creature unit Experience on attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.ezraBridger).WithGroundUnitForPlayer(1, Cards.units.sor.wampa).WithGroundUnitForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(upgradeIds(g.state.player1.groundArena[1])).toEqual([XP]);
  });
});
