import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, upgradeIds, decline } from "../priority-fixtures";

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
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_046").WithGroundUnitForPlayer(1, "SOR_164"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
    expect(g.state.player2.base.damage).toBe(3);
  });
});
