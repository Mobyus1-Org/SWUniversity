import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// JTL_219 Rafa Martez — Shrewd Sister (Unit, cost 3, 3/3 Ground, unique, Cunning)
//   "When Played/On Attack: Deal 1 damage to a friendly unit and ready a resource."

const RAFA = Cards.units.jtl.rafaMartezShrewdSister;
const MARINE = Cards.units.sor.battlefieldMarine;

const readyResources = (g: GameTestAdapter) => g.state.player1.resources.filter(r => r.ready).length;

describe("JTL_219 Rafa Martez — Shrewd Sister", () => {
  it("When Played: 1 damage to the chosen FRIENDLY unit, then readies a resource", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RAFA).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    const readyAfterPlay = readyResources(g);
    expect(prompt(g)?.type).toBe("Target");
    const friendly = g.state.player1.groundArena.map(u => u.playId);
    expect([...(prompt(g)?.fromPlayIds ?? [])].sort()).toEqual([...friendly].sort()); // no enemy
    await pick(g, 1, g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId);

    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(1);
    expect(readyResources(g)).toBe(readyAfterPlay + 1);
  });

  it("can damage herself", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RAFA).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);

    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });

  it("the resource ready is not lost when there is nothing exhausted to ready (no error)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RAFA).Build());
    // 14 resources, cost 3 → 3 exhausted; ready them all first to prove the no-op is safe
    await g.playCardFromHandAsync(1, 0);
    for (const r of g.state.player1.resources) r.ready = true;
    await pick(g, 1, g.state.player1.groundArena[0].playId);

    expect(readyResources(g)).toBe(14);
  });

  it("On Attack: the same 1 damage and resource ready", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, RAFA).WithGroundUnitForPlayer(1, MARINE).Build());
    for (let i = 0; i < 3; i++) g.state.player1.resources[i].ready = false;
    const before = readyResources(g);

    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId);

    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(1);
    expect(readyResources(g)).toBe(before + 1);
  });
});
