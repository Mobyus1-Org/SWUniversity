import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, upgradeIds } from "../priority-fixtures";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";

// ASH_255 Anakin Skywalker — You Were Right About Me (Unit, cost 5, 6/4 Ground, Heroism)
//   "Hidden. Saboteur. When Played: Give a Shield token to another friendly unit."

const ANAKIN = Cards.units.ash.anakinYouWereRightAboutMe;
const MARINE = Cards.units.sor.battlefieldMarine;
const SHIELD = Cards.upgrades.token.shield;

describe("ASH_255 Anakin Skywalker — You Were Right About Me", () => {
  it("has Hidden and Saboteur", () => {
    expect(HasHidden(ANAKIN)).toBe(true);
    expect(HasSaboteur(ANAKIN)).toBe(true);
  });

  it("When Played: shields the chosen OTHER friendly unit, never himself", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, ANAKIN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    expect(prompt(g)?.type).toBe("Target");
    expect(prompt(g)?.fromPlayIds).toEqual([marine.playId]); // not Anakin, not the enemy
    await pick(g, 1, marine.playId);

    expect(upgradeIds(g.state.player1.groundArena.find(u => u.cardId === MARINE)!)).toEqual([SHIELD]);
    expect(upgradeIds(g.state.player1.groundArena.find(u => u.cardId === ANAKIN)!)).toEqual([]);
    expect(upgradeIds(g.state.player2.groundArena[0])).toEqual([]);
  });

  it("with no other friendly unit there is nothing to shield and no prompt", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, ANAKIN).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([]);
  });
});
