import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";
import { playCost } from "@/server/engine/card-playability";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";

// LAW_063 L3-37 — Radical Instigator (Unit, cost 6, 3/2 Ground, unique, Droid)
//   "Hidden. When Played: Search the top 10 cards of your deck for any number of Droid units with
//    combined cost 5 or less and play each of them for free."

const L337 = Cards.units.law.l337RadicalInstigator;
const SBD = Cards.units.twi.superBattleDroid;           // Droid, cost 3
const DARK = Cards.units.sec.imperialDarkTrooper;       // Droid, cost 2
const MARINE = Cards.units.sor.battlefieldMarine;       // not a Droid

const offered = (g: GameTestAdapter) => (prompt(g) as unknown as { choices: { tempId: string; cardId: string }[]; maxCombinedCost?: number }).choices;

describe("LAW_063 L3-37 — Radical Instigator", () => {
  it("has Hidden", () => {
    expect(HasHidden(L337)).toBe(true);
  });

  it("offers only Droid units, with a combined-cost-5 budget; chosen Droids enter play for free", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, L337).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, DARK).WithCardInDeckForPlayer(1, SBD).Build());
    const resourcesBefore = g.state.player1.resources.filter(r => r.ready).length;
    const priceOfL337 = playCost(g.state, 1, L337);

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("DeckSearch");
    expect((prompt(g) as unknown as { maxCombinedCost?: number }).maxCombinedCost).toBe(5);
    expect(offered(g).map(c => c.cardId).sort()).toEqual([DARK, SBD].sort());
    await g.chooseDeckSearchAsync(1, offered(g).map(c => c.tempId)); // 3 + 2 = 5

    expect(ids(g.state.player1.groundArena).sort()).toEqual([L337, DARK, SBD].sort());
    // Only L3-37 was paid for: the two Droids (cost 5 between them) were free.
    expect(resourcesBefore - g.state.player1.resources.filter(r => r.ready).length).toBe(priceOfL337);
  });

  it("a selection over the 5-cost budget is rejected", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, L337).WithCardInDeckForPlayer(1, SBD).WithCardInDeckForPlayer(1, SBD).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, offered(g).map(c => c.tempId)); // 3 + 3 = 6

    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player1.groundArena.filter(u => u.cardId === SBD)).toHaveLength(0);
  });

  it("taking none is allowed (any number includes zero)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, L337).WithCardInDeckForPlayer(1, SBD).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, []);

    expect(ids(g.state.player1.groundArena)).toEqual([L337]);
  });
});
