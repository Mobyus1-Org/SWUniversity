import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const CARRIER = Cards.units.ic27.resupplyCarrier;

// IC27_092 Resupply Carrier: cost 6, 4/5 Space. "When Played: You may put the top card of your deck
// into play as a resource."
const game = (deck = 2) => {
  let b = board().WithCardInHandForPlayer(1, CARRIER);
  for (let i = 0; i < deck; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
  return load(b.Build());
};

describe("IC27_092 Resupply Carrier", () => {
  it("offers the choice when played", async () => {
    const g = game();
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
  });

  it("Yes: the top card enters play as an exhausted resource", async () => {
    const g = game();
    await F.playFromHand(g);
    const before = { res: g.state.player1.resources.length, deck: g.state.player1.deck.length };
    await g.chooseYesAsync(1);
    expect(g.state.player1.resources.length).toBe(before.res + 1);
    expect(g.state.player1.deck.length).toBe(before.deck - 1);
    expect(g.state.player1.resources[g.state.player1.resources.length - 1].ready).toBe(false);
  });

  it("No: nothing changes", async () => {
    const g = game();
    await F.playFromHand(g);
    const before = { res: g.state.player1.resources.length, deck: g.state.player1.deck.length };
    await g.chooseNoAsync(1);
    expect(g.state.player1.resources.length).toBe(before.res);
    expect(g.state.player1.deck.length).toBe(before.deck);
  });

  it("an empty deck: no offer at all", async () => {
    const g = game(0);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
