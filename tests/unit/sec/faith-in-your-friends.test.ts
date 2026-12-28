import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.sec.faithInYourFriends;

describe("SEC_211 Faith in Your Friends", () => {
  it("draws from the top 3, then disclosing makes 2 Spies", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana)
      .WithCardInHandForPlayer(1, Cards.units.sec.duchesssInvestigators).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, MARINE));
    expect(g.state.player1.hand).toHaveLength(4);
    await F.yes(g, 1);
    for (const i of [0, 1, 2]) await g.revealFromHandAsync(1, [i]);
    expect(g.state.player1.groundArena).toHaveLength(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana)
      .WithCardInHandForPlayer(1, Cards.units.sec.duchesssInvestigators).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, MARINE));
    expect(g.state.player1.hand).toHaveLength(4);
    await F.decline(g);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
