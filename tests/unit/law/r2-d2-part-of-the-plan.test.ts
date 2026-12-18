import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";

// LAW_145 R2-D2 — Part of the Plan (Unit, cost 2, 1/3 Ground, unique, Command/Heroism)
//   "When Played: Search the top 5 cards of your deck for a unit that shares an aspect with a
//    friendly unit, reveal it, and draw it. (Put the other cards on the bottom of your deck in a
//    random order.)"

const R2 = Cards.units.law.r2d2PartOfThePlan;
const MARINE = Cards.units.sor.battlefieldMarine;   // Command, Heroism — shares with R2
const SWOOP = Cards.units.sor.swoopRacer;           // Cunning only
const CSF = Cards.units.sor.consularSecurityForce;  // Vigilance, Heroism
const EVENT = Cards.events.law.commonCause;         // Command event — not a unit

const offered = (g: GameTestAdapter) => (prompt(g) as unknown as { choices: { tempId: string; cardId: string }[] }).choices;

describe("LAW_145 R2-D2 — Part of the Plan", () => {
  it("R2-D2 himself is a friendly unit: Command/Heroism units qualify, others and non-units do not", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, R2).WithCardInDeckForPlayer(1, EVENT).WithCardInDeckForPlayer(1, SWOOP).WithCardInDeckForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)?.type).toBe("DeckSearch");
    expect(offered(g).map(c => c.cardId)).toEqual([MARINE]);
    await g.chooseDeckSearchAsync(1, [offered(g)[0].tempId]);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(g.state.player1.deck).toHaveLength(2);
  });

  it("another friendly unit's aspects widen the pool", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, R2).WithGroundUnitForPlayer(1, SWOOP).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, SWOOP).Build());

    await g.playCardFromHandAsync(1, 0);

    // R2 (Command/Heroism) + Swoop Racer (Cunning): the Swoop Racer in the deck now qualifies, and so does CSF (Heroism)
    expect(offered(g).map(c => c.cardId).sort()).toEqual([CSF, SWOOP].sort());
  });

  it("control: an ENEMY unit's aspects do not widen the pool", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, R2).WithGroundUnitForPlayer(2, SWOOP).WithCardInDeckForPlayer(1, SWOOP).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
