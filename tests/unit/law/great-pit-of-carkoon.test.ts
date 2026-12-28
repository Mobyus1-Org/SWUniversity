import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.bases.law.greatPitOfCarkoon;

describe("LAW_023 Great Pit of Carkoon", () => {
  it("discards a unit from hand to search for The Sarlacc of Carkoon", async () => {
    const g = F.load(F.board().MyBase(C).WithCardInHandForPlayer(1, MARINE).WithCardInDeckForPlayer(1, Cards.units.law.sarlaccOfCarkoon).WithCardInDeckForPlayer(1, CSF));
    await g.useBaseAbilityAsync(1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.law.sarlaccOfCarkoon));
    expect(F.ids(g.state.player1.hand)).toEqual([Cards.units.law.sarlaccOfCarkoon]);
    expect(F.ids(g.state.player1.discard)).toEqual([MARINE]);
  });

  it("needs a unit in hand", async () => {
    const g = F.load(F.board().MyBase(C).WithCardInHandForPlayer(1, Cards.events.ash.recklessSacrifice));
    await g.useBaseAbilityAsync(1);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(g.state.player1.base.epicActionUsed).toBeFalsy();
  });
});
