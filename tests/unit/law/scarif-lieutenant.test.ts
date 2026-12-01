import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, XP, MARINE, CSF } = F;

// LAW_142 Scarif Lieutenant — 2/1 Ground, cost 1. "When Defeated: Give an Experience token to a friendly Rebel unit."
const LT = Cards.units.law.scarifLieutenant;
const DSS = Cards.units.sor.deathStarStormtrooper; // Imperial, not Rebel

const kill = async (g: ReturnType<typeof load>) => {
  await playFromHand(g, 0);
  await pick(g, [g.state.player1.groundArena[0].playId]);
};

describe("LAW_142 Scarif Lieutenant", () => {
  it("when defeated, gives an Experience token to a friendly Rebel unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, LT).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await kill(g);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
  });

  it("only Rebel units are offered (a Stormtrooper is not)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, LT).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, DSS).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await kill(g);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
  });

  it("control: with no friendly Rebel left there is no prompt", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, LT).WithGroundUnitForPlayer(1, DSS).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await kill(g);
    expect(prompt(g)).toBeNull();
  });

  it("an ENEMY Rebel isn't offered", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, LT).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await kill(g);
    expect(prompt(g)).toBeNull();
  });
});
