import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids, searchChoices, searchIdsFor } from "../priority-fixtures";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";

// IC27_155 Han Solo — Gamblin' Man (Unit, cost 3, 5/3 Ground, unique)
//   "Saboteur. When Played: Search the top 10 cards of your deck for a card and draw it, then
//    discard a random card from your hand."

const HAN = Cards.units.ic27.hanSoloGamblinMan;
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;
const XWING = Cards.units.sor.allianceXWing;

const setup = () => board().WithCardInHandForPlayer(1, HAN).WithCardInHandForPlayer(1, MARINE);

describe("IC27_155 Han Solo — Gamblin' Man", () => {
  it("has Saboteur", () => {
    expect(HasSaboteur(HAN)).toBe(true);
  });

  it("searches the top 10 for ANY card, draws it, then discards a random card from hand", async () => {
    const g = new GameTestAdapter();
    let b = setup();
    for (let i = 0; i < 12; i++) b = b.WithCardInDeckForPlayer(1, i === 11 ? XWING : WAMPA); // XWING is on top
    g.loadNewState(b.Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("DeckSearch");
    expect(searchChoices(g)).toHaveLength(10); // only the top 10, any card
    await g.chooseDeckSearchAsync(1, searchIdsFor(g, XWING));

    // Hand was [Marine]; drew the X-Wing; one of those two is gone, the other stays.
    expect(g.state.player1.hand).toHaveLength(1);
    expect(g.state.player1.discard).toHaveLength(1);
    expect([...ids(g.state.player1.hand), ...ids(g.state.player1.discard)].sort()).toEqual([MARINE, XWING].sort());
    expect(g.state.player1.deck).toHaveLength(11); // 12 - 1 drawn
  });

  it("with an empty deck there is nothing to search, but the random discard still happens", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.hand).toHaveLength(0);
    expect(ids(g.state.player1.discard)).toEqual([MARINE]);
  });

  it("the discard happens exactly once (no double-run)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInHandForPlayer(1, WAMPA).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.hand).toHaveLength(1);
    expect(g.state.player1.discard).toHaveLength(1);
  });
});
