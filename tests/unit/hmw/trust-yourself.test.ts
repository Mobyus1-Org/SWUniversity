import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.hmw.trustYourself;

// HMW_101 Trust Yourself: "Give a Shield token to a unit. Search the top 3 cards of your deck for a card and draw it."
describe("HMW_101 Trust Yourself", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
    .WithCardInDeckForPlayer(1, TOUGH).WithCardInDeckForPlayer(1, Cards.units.sor.wampa).WithCardInDeckForPlayer(1, MARINE));

  it("shields the chosen unit, then searches the top 3 and draws one", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toContain(Cards.upgrades.token.shield);
    expect(F.searchChoices(g)).toHaveLength(3);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, TOUGH));
    expect(me(g).hand.map(c => c.cardId)).toEqual([TOUGH]);
  });

  it("can shield an enemy unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g, 2)[0])).toContain(Cards.upgrades.token.shield);
  });

  it("with no unit in play it still searches", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, TOUGH));
    await g.playCardFromHandAsync(1, 0);
    expect(F.searchChoices(g)).toHaveLength(1);
  });
});
