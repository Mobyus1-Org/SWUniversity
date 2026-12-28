import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2


const C = Cards.events.law.daringDelve;
const AGG = Cards.units.sor.battlefieldMarine; // Command — control (not Aggression)
const AGGRESSION = Cards.units.sor.wampa;        // Aggression

// LAW_203 Daring Delve: "Discard 2 cards from your deck. You may return a Aggression card discarded this way to your hand."
describe("LAW_203 Daring Delve", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, MARINE)
    .WithCardInDeckForPlayer(1, AGGRESSION).WithCardInDeckForPlayer(1, AGG));

  it("discards 2 and may return the Aggression card among them", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    expect(me(g).deck).toHaveLength(1);
    expect(F.prompt(g)?.type).toBe("Target");
    await F.pick(g, 1, me(g).discard.find(c => c.cardId === AGGRESSION)!.playId);
    expect(me(g).hand.map(c => c.cardId)).toEqual([AGGRESSION]);
    expect(me(g).discard.map(c => c.cardId)).not.toContain(AGGRESSION);
  });

  it("may be declined", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await F.chooseNothing(g);
    expect(me(g).hand).toHaveLength(0);
    expect(me(g).discard.map(c => c.cardId)).toContain(AGGRESSION);
  });

  it("offers nothing when no discarded card is Aggression", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, AGG));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeFalsy();
    expect(me(g).deck).toHaveLength(0);
  });

  it("does not offer an Aggression card that was already in the discard pile", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(1, AGGRESSION)
      .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, AGG));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeFalsy();
  });
});
