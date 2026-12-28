import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.bases.law.shipbreakingYard;

describe("LAW_026 Shipbreaking Yard", () => {
  it("discards 3 and may return one to the top of the deck", async () => {
    const g = F.load(F.board().MyBase(C).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE));
    await g.useBaseAbilityAsync(1);
    await g.chooseOptionAsync(1, g.state.player1.discard[0].playId);
    expect(g.state.player1.discard).toHaveLength(2);
    expect(F.ids(g.state.player1.deck)).toEqual([CSF, MARINE]);
    expect(g.state.player1.base.epicActionUsed).toBe(true);
  });
});
