import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.shd.bountyPosting;

describe("SHD_228 Bounty Posting", () => {
  it("draws a Bounty upgrade and may play it", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithCardInDeckForPlayer(1, Cards.upgrades.shd.topTarget).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.upgrades.shd.topTarget));
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(F.upgradeIds(g.state.player2.groundArena[0])).toEqual([Cards.upgrades.shd.topTarget]);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithCardInDeckForPlayer(1, Cards.upgrades.shd.topTarget).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.upgrades.shd.topTarget));
    await F.decline(g);
    expect(F.ids(g.state.player1.hand)).toEqual([Cards.upgrades.shd.topTarget]);
  });
});
