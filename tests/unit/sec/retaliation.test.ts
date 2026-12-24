import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("SEC_077 Retaliation", () => {
  const build = () => load(board().WithActivePlayer(2)
    .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE)
    .WithCardInHandForPlayer(1, Cards.events.sec.retaliation));
  it("defeats only a unit that damaged a base in combat this phase", async () => {
    const g = build();
    const attacker = g.state.player2.groundArena[0].playId;
    await attack(g, 2, attacker, "base");
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([attacker]);
    await pick(g, 1, attacker);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });
  it("counts Overwhelm damage", async () => {
    const g = load(board().WithActivePlayer(2).WithGroundUnitForPlayer(2, Cards.units.sor.wampa)
      .WithGroundUnitForPlayer(1, Cards.units.sor.deathStarStormtrooper)
      .WithCardInHandForPlayer(1, Cards.events.sec.retaliation));
    const wampa = g.state.player2.groundArena[0].playId;
    await attack(g, 2, wampa, g.state.player1.groundArena[0].playId);
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([wampa]);
  });
  it("counts ability damage from a unit's When Played", async () => {
    const g = load(board().WithActivePlayer(2).WithCardInHandForPlayer(2, "SHD_160")
      .WithCardInHandForPlayer(1, Cards.events.sec.retaliation));
    await g.playCardFromHandAsync(2, 0);
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });
  it("has no target when no unit damaged a base", async () => {
    const g = build();
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
