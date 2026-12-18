import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";

// HMW_123 King Grakchawwaa — King of Kashyyyk (Unit, cost 6, 6/6 Ground, unique, Wookiee)
//   "When Played: For each other friendly Wookiee unit, resource the top card of your deck. Ready
//    each card resourced this way."

const KING = Cards.units.hmw.kingGrakchawwaa;
const WOOKIEE = Cards.units.ash.wookieeChieftain; // Wookiee, not unique (two copies are legal)
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;
const XWING = Cards.units.sor.allianceXWing;

describe("HMW_123 King Grakchawwaa", () => {
  it("resources one card per OTHER friendly Wookiee, each ready", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, KING).WithGroundUnitForPlayer(1, WOOKIEE).WithGroundUnitForPlayer(1, WOOKIEE)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, XWING).WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    const added = g.state.player1.resources.slice(before);
    // The top of the deck is the END of the array: WAMPA then XWING.
    expect(ids(added)).toEqual([WAMPA, XWING]);
    expect(added.every(r => r.ready)).toBe(true);
    expect(ids(g.state.player1.deck)).toEqual([MARINE]);
  });

  it("does not count himself, non-Wookiees or enemy Wookiees", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, KING).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, WOOKIEE)
        .WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.resources).toHaveLength(before);
    expect(g.state.player1.deck).toHaveLength(1);
  });

  it("with fewer cards in the deck than Wookiees, resources as many as it can", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, KING).WithGroundUnitForPlayer(1, WOOKIEE).WithGroundUnitForPlayer(1, WOOKIEE)
        .WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.resources).toHaveLength(before + 1);
  });
});
