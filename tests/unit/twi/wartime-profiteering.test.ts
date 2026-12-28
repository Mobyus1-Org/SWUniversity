import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const WAMPA = Cards.units.sor.wampa; // 4/5 Ground


const C = Cards.events.twi.wartimeProfiteering;
// TWI_188 Wartime Profiteering: "Look at cards from the top of your deck equal to the number of units that were defeated this phase. Draw 1 and put the others on the bottom."
describe("TWI_188 Wartime Profiteering", () => {
  const deck = (b: ReturnType<typeof F.board>) => b.WithCardInDeckForPlayer(1, TOUGH).WithCardInDeckForPlayer(1, WAMPA).WithCardInDeckForPlayer(1, MARINE);
  const trade = async (g: G) => {
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId); // two Marines trade
    await g.dispatchAsync(2, "pass-action", {});
  };

  it("looks at as many cards as units defeated and draws one", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE)));
    await trade(g);
    await play(g);
    expect(F.searchChoices(g)).toHaveLength(2);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, WAMPA));
    expect(me(g).hand.map(c => c.cardId)).toEqual([WAMPA]);
    expect(me(g).deck).toHaveLength(2);
    expect(me(g).deck[1].cardId).toBe(TOUGH); // the other looked-at card went to the bottom
  });

  it("the draw is not optional", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE)));
    await trade(g);
    await play(g);
    await g.chooseDeckSearchAsync(1, []);
    expect(me(g).hand).toHaveLength(1);
  });

  it("with no unit defeated nothing happens", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C)));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
    expect(me(g).hand).toHaveLength(0);
  });
});
