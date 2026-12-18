import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, upgradeIds } from "../priority-fixtures";

// LAW_147 Jaunty Light Freighter (Unit, cost 4, 1/1 Space, Command/Heroism)
//   "When Played: Give an Experience token to this unit for each different aspect among units
//    you control."

const JAUNTY = Cards.units.law.jauntyLightFreighter;
const XP = Cards.upgrades.token.experience;
const MARINE = Cards.units.sor.battlefieldMarine;  // Command, Heroism  (nothing new)
const CSF = Cards.units.sor.consularSecurityForce; // Vigilance, Heroism (+Vigilance)
const SWOOP = Cards.units.sor.swoopRacer;          // Cunning (+Cunning)

const xp = (g: GameTestAdapter) => upgradeIds(g.state.player1.spaceArena.find(u => u.cardId === JAUNTY)!);

describe("LAW_147 Jaunty Light Freighter", () => {
  it("counts its own aspects: alone it is Command + Heroism = 2 tokens", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, JAUNTY).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(xp(g)).toEqual([XP, XP]);
  });

  it("each DIFFERENT aspect among your units adds one; repeats do not", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, JAUNTY).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, SWOOP).Build(),
    );

    await g.playCardFromHandAsync(1, 0);

    expect(xp(g)).toHaveLength(4); // Command, Heroism, Vigilance, Cunning
  });

  it("control: enemy units' aspects are not counted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, JAUNTY).WithGroundUnitForPlayer(2, SWOOP).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(xp(g)).toHaveLength(2);
  });
});
