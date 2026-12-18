import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// HMW_244 Separatist Harbinger (Unit, cost 3, 1/4 Space, Villainy)
//   "When Played/On Attack: An opponent chooses a unit or base they control. You may deal 2 damage to it."

const HARBINGER = Cards.units.hmw.separatistHarbinger;
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;

describe("HMW_244 Separatist Harbinger — When Played", () => {
  it("the opponent names one of THEIR units; you may deal 2 damage to it", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, HARBINGER).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    const offered = prompt(g)?.fromPlayIds ?? [];
    expect(offered).toContain(g.state.player2.groundArena[0].playId);
    expect(offered).toContain("player2.base");
    expect(offered).not.toContain(g.state.player1.groundArena[0].playId); // never the caster's own
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);

    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(0);
  });

  it("the opponent may instead name their BASE", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, HARBINGER).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 2, "player2.base");
    await g.chooseYesAsync(1);

    expect(g.state.player2.base.damage).toBe(2);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("declining deals no damage", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, HARBINGER).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});

describe("HMW_244 Separatist Harbinger — On Attack", () => {
  it("fires on attack too, before combat damage", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, HARBINGER).WithGroundUnitForPlayer(2, CSF).Build());

    await g.attackWithSpaceUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    await g.chooseYesAsync(1);

    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(1); // the attack itself still landed
  });
});
