import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.events.twi.privateManufacturing;
const pickHand = (g: G, i: number) => g.chooseOptionAsync(1, String(i));

// TWI_257 Private Manufacturing: "Draw 2 cards. If you control no token units, put 2 cards from your hand on the bottom of your deck in any order."
describe("TWI_257 Private Manufacturing", () => {
  const deck = (b: ReturnType<typeof F.board>) => b.WithCardInDeckForPlayer(1, Cards.units.sor.wampa).WithCardInDeckForPlayer(1, TOUGH);

  it("draws 2, then puts 2 hand cards on the bottom in the order picked", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE)));
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).hand).toHaveLength(3);
    await pickHand(g, 0);
    await pickHand(g, 0);
    expect(me(g).hand).toHaveLength(1);
    expect(me(g).deck).toHaveLength(2); // the two cards put back; deck was emptied by the draw
    expect(me(g).deck.map(c => c.cardId)).toEqual([TOUGH, MARINE]); // each pick goes to the very bottom, so the later pick sits lowest
  });

  it("with a token unit you only draw", async () => {
    const g = F.load(deck(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.token.cloneTrooper)));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeFalsy();
    expect(me(g).hand).toHaveLength(2);
  });
});
