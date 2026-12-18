import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, upgradeIds, ids } from "../priority-fixtures";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";

// HMW_200 Rish Loo — Traitorous Minister (Unit, cost 4, 3/2 Ground, unique)
//   "Hidden. When Played: Take control of an enemy non-leader unit with a Weakness token on it. At
//    the start of the next regroup phase, its owner takes control of it."

const RISH = Cards.units.hmw.rishLooTraitorousMinister;
const WEAKNESS = Cards.units.token.weakness;
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const weak = { cardId: WEAKNESS, playId: "@", owner: 2 as const, controller: 2 as const };

async function toRegroup(g: GameTestAdapter) {
  await g.dispatchAsync(2, "pass-action", {});
  await g.dispatchAsync(1, "pass-action", {});
}

describe("HMW_200 Rish Loo — Traitorous Minister", () => {
  it("has Hidden", () => {
    expect(HasHidden(RISH)).toBe(true);
  });

  it("takes control of the chosen enemy unit that has a Weakness token — only those are offered", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, RISH).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE)
        .WithUpgradesOnGroundUnitForPlayer(2, 0, [weak]).Build(),
    );

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]); // the Weakened CSF, not the Marine
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(ids(g.state.player1.groundArena)).toContain(CSF);
    expect(ids(g.state.player2.groundArena)).toEqual([MARINE]);
    const stolen = g.state.player1.groundArena.find(u => u.cardId === CSF)!;
    expect(stolen.controller).toBe(1);
    expect(upgradeIds(stolen)).toContain(WEAKNESS); // the token stays on it
  });

  it("at the start of the next regroup phase its owner takes it back", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, RISH).WithGroundUnitForPlayer(2, CSF).WithUpgradesOnGroundUnitForPlayer(2, 0, [weak]).WithInitiativePlayerBeing(1).Build(),
    );

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player1.groundArena)).toContain(CSF);
    await toRegroup(g);

    expect(ids(g.state.player2.groundArena)).toEqual([CSF]);
    expect(g.state.player2.groundArena[0].controller).toBe(2);
    expect(ids(g.state.player1.groundArena)).toEqual([RISH]);
  });

  it("with no enemy unit carrying a Weakness token there is no prompt", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RISH).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(ids(g.state.player2.groundArena)).toEqual([CSF]);
  });

  it("a FRIENDLY unit with a Weakness token is not a legal target", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, RISH).WithGroundUnitForPlayer(1, MARINE)
        .WithUpgradesOnGroundUnitForPlayer(1, 0, [{ ...weak, owner: 1, controller: 1 }]).Build(),
    );

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
