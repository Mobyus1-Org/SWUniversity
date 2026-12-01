import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { playCost } from "@/server/engine/card-playability";
const { board, load, playFromHand, attackBase, MARINE } = F;

// LAW_158 Khetanna — Upon the Dune Sea: 2/4 Ground, cost 3. "When Played/On Attack: The next Underworld unit
// you play this phase costs 1 resource less."
const KHETANNA = Cards.units.law.khetannaUponTheDuneSea;
const VAL = Cards.units.law.valItsBeenARideBabe; // Underworld, cost 2
const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;

async function costOfNext(g: ReturnType<typeof load>, handIdx: number) {
  const before = spent(g);
  await playFromHand(g, handIdx);
  return spent(g) - before;
}

describe("LAW_158 Khetanna (Upon the Dune Sea)", () => {
  it("When Played: the next Underworld unit costs 1 less", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KHETANNA).WithCardInHandForPlayer(1, VAL).Build());
    const full = playCost(g.state, 1, VAL);
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "pass-action", {});
    expect(await costOfNext(g, 0)).toBe(full - 1);
  });

  it("only the NEXT one: a second Underworld unit pays full price", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KHETANNA).WithCardInHandForPlayer(1, VAL).WithCardInHandForPlayer(1, Cards.units.law.twoFacedTroig).Build());
    const troigFull = playCost(g.state, 1, Cards.units.law.twoFacedTroig);
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "pass-action", {});
    await playFromHand(g, 0); // Val, discounted — it Shields another friendly unit
    const prompted = g.lastDispatchResponse?.resolutionNeeded;
    if (prompted) await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    expect(await costOfNext(g, 0)).toBe(troigFull); // Troig: full price
  });

  it("a non-Underworld unit neither uses nor loses the discount", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KHETANNA).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, VAL).Build());
    const marineFull = playCost(g.state, 1, MARINE);
    const valFull = playCost(g.state, 1, VAL);
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "pass-action", {});
    expect(await costOfNext(g, 0)).toBe(marineFull); // Marine: full price
    await g.dispatchAsync(2, "pass-action", {});
    expect(await costOfNext(g, 0)).toBe(valFull - 1); // Val: still discounted
  });

  it("On Attack gives the same discount", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, KHETANNA).WithCardInHandForPlayer(1, VAL).Build());
    const full = playCost(g.state, 1, VAL);
    await attackBase(g, 0);
    await g.dispatchAsync(2, "pass-action", {});
    expect(await costOfNext(g, 0)).toBe(full - 1);
  });

  it("control: without Khetanna, Val costs 2", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VAL).Build());
    expect(await costOfNext(g, 0)).toBe(playCost(g.state, 1, VAL));
  });

  it("the discount lapses with the phase", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KHETANNA).Build());
    await playFromHand(g, 0);
    expect(g.state.currentEffects.some(e => e.cardId === "LAW_158_next_underworld" && e.duration === "Phase")).toBe(true);
  });
});
