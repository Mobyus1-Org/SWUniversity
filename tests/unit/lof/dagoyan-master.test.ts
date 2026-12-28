import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.lof.dagoyanMaster;

describe("LOF_115 Dagoyan Master", () => {
  it("When Played: uses the Force to draw a Force unit from the top 5", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.sor.obiWanKenobi).WithCardInDeckForPlayer(1, MARINE));
    F.setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.sor.obiWanKenobi));
    expect(F.ids(g.state.player1.hand)).toEqual([Cards.units.sor.obiWanKenobi]);
    expect(g.state.player1.supplemental.forceToken).toBe(false);
  });

  it("When Defeated: offers the same", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C, true, 4).WithGroundUnitForPlayer(2, CSF).WithCardInDeckForPlayer(1, Cards.units.sor.obiWanKenobi));
    F.setForce(g, 1);
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.yes(g, 1);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.sor.obiWanKenobi));
    expect(F.ids(g.state.player1.hand)).toEqual([Cards.units.sor.obiWanKenobi]);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.sor.obiWanKenobi).WithCardInDeckForPlayer(1, MARINE));
    F.setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
