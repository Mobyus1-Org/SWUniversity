import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, upgradeIds } from "../priority-fixtures";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";

// LAW_055 Chopper — Spectre Three (Unit, cost 2, 1/2 Ground, unique)
//   "Raid 1. When Played: Give an Experience token to this unit. If you control a Cunning or
//    Vigilance unit, give 2 Experience tokens to him instead."

const CHOPPER = Cards.units.law.chopperSpectreThree;
const XP = Cards.upgrades.token.experience;
const MARINE = Cards.units.sor.battlefieldMarine;                  // Command/Heroism
const CSF = Cards.units.sor.consularSecurityForce;                 // Vigilance/Heroism
const SWOOP = Cards.units.sor.swoopRacer;                          // Cunning

const chopperXp = (g: GameTestAdapter) => upgradeIds(g.state.player1.groundArena.find(u => u.cardId === CHOPPER)!);

describe("LAW_055 Chopper — Spectre Three", () => {
  it("has Raid 1", () => {
    expect(RaidAmount(CHOPPER)).toBe(1);
  });

  it("alone (or with no Cunning/Vigilance friend): 1 Experience token, no prompt", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CHOPPER).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(chopperXp(g)).toEqual([XP]);
  });

  it("with a friendly Vigilance unit: 2 Experience tokens instead", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CHOPPER).WithGroundUnitForPlayer(1, CSF).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(chopperXp(g)).toEqual([XP, XP]);
  });

  it("with a friendly Cunning unit: 2 Experience tokens instead", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CHOPPER).WithGroundUnitForPlayer(1, SWOOP).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(chopperXp(g)).toEqual([XP, XP]);
  });

  it("control: an ENEMY Cunning/Vigilance unit does not count", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CHOPPER).WithGroundUnitForPlayer(2, SWOOP).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(chopperXp(g)).toEqual([XP]);
  });
});
