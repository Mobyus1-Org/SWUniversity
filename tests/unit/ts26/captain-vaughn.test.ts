import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Rebel Trooper
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const WAMPA = Cards.units.sor.wampa; // Creature


const C = Cards.units.ts26.captainVaughn;
const pickHand = (g: G, i: number) => g.dispatchAsync(1, "choose-target", { targetIndices: [i] });

// TS26_39 Captain Vaughn: "Grit. When Defeated: Search the top 3 cards of your deck for a card and draw it. Then, put a card from your hand on top of your deck."
describe("TS26_39 Captain Vaughn", () => {
  it("has Grit", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(HasKeyword(C, "Grit", units(g)[0].playId, 1)).toBe(true);
  });

  it("when defeated: draws a card from the top 3, then puts a hand card on top of the deck", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE)
      .WithCardInDeckForPlayer(1, WAMPA).WithCardInDeckForPlayer(1, TOUGH).WithCardInDeckForPlayer(1, MARINE));
    units(g)[0].damage = 4; // 1 HP left — the Marine's counter-damage defeats him
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(F.searchChoices(g)).toHaveLength(3);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, TOUGH));
    expect(me(g).hand.map(c => c.cardId)).toEqual([TOUGH]);
    await pickHand(g, 0);
    expect(me(g).hand).toHaveLength(0);
    expect(me(g).deck[me(g).deck.length - 1].cardId).toBe(TOUGH); // on top (array end)
  });

  it("with nothing drawn (and an empty hand) no card has to be put back", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(1, WAMPA));
    units(g)[0].damage = 4;
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await g.chooseDeckSearchAsync(1, []);
    expect(F.prompt(g)).toBeFalsy();
    expect(me(g).hand).toHaveLength(0);
  });
});
