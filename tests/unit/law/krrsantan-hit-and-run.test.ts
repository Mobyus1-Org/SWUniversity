import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
const { board, load, MARINE } = F;

// LAW_084 Krrsantan — Hit and Run: 7/7 Ground, cost 8. "Ambush. Overwhelm. Action [discard 2 cards from your
// hand]: Return this unit to your hand (from play)."
const KRR = Cards.units.law.krrsantanHitAndRun;

function game(handSize: number) {
  let b = board().WithGroundUnitForPlayer(1, KRR);
  for (let i = 0; i < handSize; i++) b = b.WithCardInHandForPlayer(1, MARINE);
  return load(b.Build());
}
const use = async (g: ReturnType<typeof load>) =>
  g.dispatchAsync(1, "use-ability", { cardId: KRR, playId: g.state.player1.groundArena[0].playId });

describe("LAW_084 Krrsantan (Hit and Run)", () => {
  it("discarding 2 cards returns him to your hand", async () => {
    const g = game(3);
    await use(g);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player1.hand.some(c => c.cardId === KRR)).toBe(true);
    expect(g.state.player1.hand).toHaveLength(2); // 3 − 2 discarded + himself
    expect(g.state.player1.discard.filter(c => c.cardId === MARINE)).toHaveLength(2);
  });

  it("the Action costs no Exhaust: a unit that has already attacked this round can still use it", async () => {
    const g = game(2);
    g.state.player1.groundArena[0].ready = false;
    await use(g);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player1.hand.some(c => c.cardId === KRR)).toBe(true);
  });

  it("with fewer than 2 cards in hand the Action can't be used", async () => {
    const g = game(1);
    await use(g);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });

  it("with an empty hand it can't be used either", async () => {
    const g = game(0);
    await use(g);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });

  it("returned to hand he can be played again (his Ambush is back)", async () => {
    const g = game(2);
    await use(g);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 0);
    expect(g.state.player1.hand).toHaveLength(1);
  });

  it("Ambush and Overwhelm are registered", () => {
    expect(HasOverwhelm(KRR)).toBe(true);
    expect(HasAmbush(KRR, undefined, undefined, 1)).toBe(true);
  });
});
