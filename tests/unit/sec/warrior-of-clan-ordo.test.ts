import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, no } from "../priority-fixtures";

describe("SEC_164 Warrior of Clan Ordo", () => {
  const build = (hand: string[]) => {
    let b = board().WithGroundUnitForPlayer(1, Cards.units.sec.warriorOfClanOrdo);
    for (const c of hand) b = b.WithCardInHandForPlayer(1, c);
    return load(b);
  };
  const AGGRO = Cards.units.sor.deathStarStormtrooper;
  it("deals nothing to your base if you disclose Aggression", async () => {
    const g = build([AGGRO]);
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage).toBe(0);
    expect(g.state.player2.base.damage).toBe(3);
  });
  it("deals 2 to your base if you decline", async () => {
    const g = build([AGGRO]);
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await no(g, 1);
    expect(g.state.player1.base.damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(3);
  });
  it("deals 2 to your base if you cannot disclose", async () => {
    const g = build([]);
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(3);
  });
});
