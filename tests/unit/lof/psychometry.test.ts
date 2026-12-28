import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.lof.psychometry;

describe("LOF_219 Psychometry", () => {
  it("draws a card sharing a Trait with another card in your discard", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(1, MARINE)
      .WithCardInDeckForPlayer(1, Cards.units.ash.onyxCinder).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, g.state.player1.discard.find(c => c.cardId === MARINE)!.playId);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, MARINE));
    expect(F.ids(g.state.player1.hand)).toEqual([MARINE]);
  });
});
