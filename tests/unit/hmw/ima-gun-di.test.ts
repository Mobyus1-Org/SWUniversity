import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.hmw.imaGunDi;

describe("HMW_044 Ima-Gun Di", () => {
  it("When Defeated with fewer resources: resource a card from hand, then the top card", async () => {
    const g = F.load(F.board().FillResourcesForPlayer(2, MARINE, 3).WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    const before = g.state.player1.resources.length;
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player1.resources).toHaveLength(before + 2);
    expect(g.state.player1.hand).toHaveLength(0);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().FillResourcesForPlayer(2, MARINE, 3).WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.decline(g);
    expect(g.state.player1.hand).toHaveLength(1);
  });
});
