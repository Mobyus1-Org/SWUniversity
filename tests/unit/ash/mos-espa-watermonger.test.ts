import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });


const C = Cards.units.ash.mosEspaWatermonger;
const FILLER = Cards.units.sor.consularSecurityForce;

// ASH_260 Mos Espa Watermonger: "When Played: You may draw a card. If you do, discard a card."
describe("ASH_260 Mos Espa Watermonger", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, FILLER));

  it("draws, then discards a card of your choice", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    expect(me(g).hand.map(c => c.cardId)).toEqual([FILLER]);
    expect(F.prompt(g)?.type).toBeTruthy();
    await discardAt(g, 0);
    expect(me(g).hand).toHaveLength(0);
    expect(me(g).discard.map(c => c.cardId)).toContain(FILLER);
    expect(me(g).deck).toHaveLength(0);
  });

  it("may be declined: nothing drawn, nothing discarded", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(me(g).hand).toHaveLength(0);
    expect(me(g).deck).toHaveLength(1);
    expect(me(g).discard).toHaveLength(0);
  });

  it("with an empty deck nothing is drawn, so nothing is discarded", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    expect(me(g).hand.map(c => c.cardId)).toEqual([MARINE]);
  });
});
