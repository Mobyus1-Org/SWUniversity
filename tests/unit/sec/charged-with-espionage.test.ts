import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.sec.chargedWithEspionage;

describe("SEC_230 Charged with Espionage", () => {
  it("disclosing CunningCunning discards a unit from the opponent's hand", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana)
      .WithCardInHandForPlayer(2, Cards.events.ash.recklessSacrifice).WithCardInHandForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await g.revealFromHandAsync(1, [0]);
    await g.revealFromHandAsync(1, [1]);
    await g.chooseCardFromHandAsync(1, 1);
    expect(F.ids(g.state.player2.hand)).toEqual([Cards.events.ash.recklessSacrifice]);
    expect(F.ids(g.state.player2.discard)).toEqual([MARINE]);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana).WithCardInHandForPlayer(1, Cards.units.sor.leiaOrgana)
      .WithCardInHandForPlayer(2, Cards.events.ash.recklessSacrifice).WithCardInHandForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player2.hand).toHaveLength(2);
  });
});
