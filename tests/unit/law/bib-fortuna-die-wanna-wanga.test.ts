import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt } from "../priority-fixtures";

// LAW_134 Bib Fortuna — Die Wanna Wanga? (Unit, cost 2, 3/2 Ground, unique, Underworld)
//   "When Played: If you control another Underworld unit, create a Credit token."

const BIB = Cards.units.law.bibFortunaDieWannaWanga;
const SPACER = Cards.units.sor.cartelSpacer;    // Underworld
const MARINE = Cards.units.sor.battlefieldMarine;

const credits = (g: GameTestAdapter, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).supplemental.creditTokens ?? 0;

describe("LAW_134 Bib Fortuna — Die Wanna Wanga?", () => {
  it("with another friendly Underworld unit: creates a Credit token", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BIB).WithSpaceUnitForPlayer(1, SPACER).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(credits(g)).toBe(1);
  });

  it("control: he does not count himself", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BIB).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(credits(g)).toBe(0);
  });

  it("control: an ENEMY Underworld unit does not count", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BIB).WithSpaceUnitForPlayer(2, SPACER).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(credits(g)).toBe(0);
    expect(credits(g, 2)).toBe(0);
  });
});
