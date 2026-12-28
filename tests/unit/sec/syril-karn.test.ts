import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.syrilKarn;

describe("SEC_133 Syril Karn", () => {
  it("discloses, then the chosen unit's controller discards or takes 2", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(2, MARINE)
      .WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.yes(g, 1);
    for (const i of [0, 1, 2]) await g.revealFromHandAsync(1, [i]);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.decline(g, 2);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player2.hand).toHaveLength(1);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(2, MARINE)
      .WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });
});
