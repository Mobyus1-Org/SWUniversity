import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, prompt } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("SEC_104 Figure of Unity", () => {
  const UPG = Cards.upgrades.sec.figureOfUnity;
  const build = (ready: boolean) => load(board().MyBase(Cards.bases.common.blue30HP, 5)
    .WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi, ready).WithGroundUnitForPlayer(1, MARINE)
    .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(UPG, 1)]));
  it("gives other friendly units Overwhelm, Raid 1 and Restore 1 while the host is ready", async () => {
    const g = build(true);
    const [host, marine] = g.state.player1.groundArena;
    expect(HasOverwhelm(marine.cardId, marine.playId, 1, "x", 2)).toBe(true);
    expect(HasOverwhelm(host.cardId, host.playId, 1, "x", 2)).toBeFalsy();
    await attack(g, 1, marine.playId, "base");
    expect(g.state.player2.base.damage).toBe(4);
    expect(g.state.player1.base.damage).toBe(4);
  });
  it("gives nothing while the host is exhausted", async () => {
    const g = build(false);
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    expect(g.state.player2.base.damage).toBe(3);
    expect(g.state.player1.base.damage).toBe(5);
  });
  it("attaches only to a unique unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, Cards.units.lof.kiAdiMundi).WithCardInHandForPlayer(1, Cards.upgrades.sec.figureOfUnity));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });
});
