import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, upgradeIds } from "../priority-fixtures";

// HMW_079 Radiant VII — Negotiating for Naboo (Unit, cost 6, 5/7 Space, unique)
//   "When Played: You may deal 3 damage to this unit. If you do, give a Shield token to it."

const RADIANT = Cards.units.hmw.radiantViiNegotiatingForNaboo;
const SHIELD = Cards.upgrades.token.shield;

const radiant = (g: GameTestAdapter) => g.state.player1.spaceArena.find(u => u.cardId === RADIANT)!;

describe("HMW_079 Radiant VII — Negotiating for Naboo", () => {
  it("accepting: takes 3 damage, THEN gains a Shield (so the Shield does not absorb the damage)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RADIANT).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);

    expect(radiant(g).damage).toBe(3);
    expect(upgradeIds(radiant(g))).toEqual([SHIELD]);
  });

  it("declining: no damage and no Shield", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RADIANT).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(radiant(g).damage).toBe(0);
    expect(upgradeIds(radiant(g))).toEqual([]);
  });
});
