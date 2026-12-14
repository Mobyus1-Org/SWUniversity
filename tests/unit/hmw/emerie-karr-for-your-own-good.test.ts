import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const EMERIE = Cards.units.hmw.emerieKarr;

const ready = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => r.ready).length;
const offered = (g: ReturnType<typeof load>) => (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];

/** After Emerie resolved: P2 passes, P1 plays the marine in hand, returning the resources it cost. */
async function costOfNextMarine(g: ReturnType<typeof load>): Promise<number> {
  await g.dispatchAsync(2, "pass-action", {});
  const before = ready(g);
  await F.playFromHand(g);
  return before - ready(g);
}

// HMW_130 Emerie Karr: "When Played: You may deal 1 damage to another ground unit. If you control that
// unit, the next unit you play this phase costs 1 resource less."
describe("HMW_130 Emerie Karr", () => {
  const withMarineInHand = () => board().WithCardInHandForPlayer(1, EMERIE).WithCardInHandForPlayer(1, MARINE);

  it("damaging a friendly ground unit makes the next unit cost 1 less", async () => {
    const mine = load(withMarineInHand().WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(mine);
    await mine.chooseYesAsync(1);
    await F.pick(mine, [mine.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(mine.state.player1.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(1);
    const discounted = await costOfNextMarine(mine);

    // control: the same line aimed at an ENEMY unit leaves the next unit at full price
    const theirs = load(withMarineInHand().WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(theirs);
    await theirs.chooseYesAsync(1);
    await F.pick(theirs, [theirs.state.player2.groundArena[0].playId]);
    const full = await costOfNextMarine(theirs);

    expect(discounted).toBe(full - 1);
  });

  it("damaging an enemy unit deals the damage but grants no discount", async () => {
    const g = load(withMarineInHand().WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    expect(g.state.currentEffects.some(e => e.cardId === "HMW_130")).toBe(false);
  });

  it("declining deals no damage and grants no discount", async () => {
    const g = load(withMarineInHand().WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(0);
    expect(g.state.currentEffects.some(e => e.cardId === "HMW_130")).toBe(false);
  });

  it("'another' ground unit — she cannot target herself, and space units are not offered", async () => {
    const g = load(withMarineInHand().WithGroundUnitForPlayer(2, MARINE).WithSpaceUnitForPlayer(2, F.XWING).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect(offered(g)).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("with no other ground unit there is nothing to offer", async () => {
    const g = load(withMarineInHand().Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("a friendly unit the damage defeats still counts as 'a unit you control'", async () => {
    const g = load(withMarineInHand().WithGroundUnitForPlayer(1, MARINE, true, 2).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(g.state.player1.groundArena.some(u => u.cardId === MARINE)).toBe(false);
    expect(g.state.currentEffects.some(e => e.cardId === "HMW_130")).toBe(true);
  });

  it("the discount is spent by the next unit — the one after it pays full price", async () => {
    const g = load(withMarineInHand().WithCardInHandForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    const first = await costOfNextMarine(g);
    const second = await costOfNextMarine(g);
    expect(second).toBe(first + 1);
  });
});
