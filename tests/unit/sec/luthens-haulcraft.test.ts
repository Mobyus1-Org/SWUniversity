import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.luthensHaulcraft;

describe("SEC_153 Luthen's Haulcraft", () => {
  it("When Defeated: disclose to make the opponent discard 2", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C, true, 2).WithSpaceUnitForPlayer(2, Cards.units.ash.onyxCinder)
      .WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await F.yes(g, 1);
    await g.revealFromHandAsync(1, [0]);
    await g.revealFromHandAsync(1, [1]);
    await g.chooseCardFromHandAsync(2, 0);
    await g.chooseCardFromHandAsync(2, 0);
    expect(g.state.player2.hand).toHaveLength(0);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C, true, 2).WithSpaceUnitForPlayer(2, Cards.units.ash.onyxCinder)
      .WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await F.decline(g);
    expect(g.state.player2.hand).toHaveLength(2);
  });
});
