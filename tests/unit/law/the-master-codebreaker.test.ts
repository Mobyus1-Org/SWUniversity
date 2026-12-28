import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.law.theMasterCodebreaker;
const GAMBIT = Cards.events.ash.recklessSacrifice;
import { playCost } from "@/server/engine/card-playability";

describe("LAW_229 The Master Codebreaker", () => {
  it("searches the top 8 for a Gambit card, and discounts the first one each round", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, GAMBIT).WithCardInDeckForPlayer(1, MARINE));
    const before = playCost(g.state, 1, GAMBIT);
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, GAMBIT));
    expect(F.ids(g.state.player1.hand)).toEqual([GAMBIT]);
    expect(playCost(g.state, 1, GAMBIT)).toBe(before - 1);
    g.state.roundState.cardsPlayedThisRound.push({ fromPlayer: 1, cardId: GAMBIT, playId: "x", playedAs: "Event" });
    expect(playCost(g.state, 1, GAMBIT)).toBe(before);
  });
});
