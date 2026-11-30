import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
const { load, MARINE, SHIELD } = F;
const BOBA = Cards.units.hmw.bobaFettFamilyFound;
const GARRISON = Cards.units.hmw.outerRimGarrison; // 6/6 Ground, Ambush + Overwhelm, cost 7

// HMW_225 Boba Fett — Family Found: Cunning, cost 3, 1/5 Ground Tusken, unique.
//   "Ambush / When a friendly unit with Ambush enters play: Give it Raid 1 and Saboteur for this phase."
// Leia + a yellow (Cunning) base: Garrison is Command, so give it 14 resources and ignore the penalty.
function game(opts: { boba?: boolean; hand: string[]; enemyShielded?: boolean }) {
  let b = new GameStateBuilder()
    .MyBase(Cards.bases.common.yellow30HP).MyLeader(Cards.leaders.sor.leiaOrgana)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 14)
    .WithGroundUnitForPlayer(2, MARINE);
  if (opts.enemyShielded) b = b.WithUpgradesOnGroundUnitForPlayer(2, 0, [F.up(SHIELD, 2)]);
  if (opts.boba) b = b.WithGroundUnitForPlayer(1, BOBA);
  for (const c of opts.hand) b = b.WithCardInHandForPlayer(1, c);
  return load(b.Build());
}
const find = (g: ReturnType<typeof load>, cardId: string) => g.state.player1.groundArena.find(u => u.cardId === cardId)!;

describe("HMW_225 Boba Fett — Family Found", () => {
  it("has Ambush himself", () => {
    const g = game({ boba: true, hand: [] });
    expect(HasAmbush(BOBA, find(g, BOBA).playId, "Hand", 1)).toBe(true);
  });

  it("an Ambush unit entering play gains Raid 1 and Saboteur", async () => {
    const g = game({ boba: true, hand: [GARRISON] });
    await F.playFromHand(g);
    await g.chooseNoAsync(1); // decline the Ambush attack; the grant is already there
    const garrison = find(g, GARRISON);
    expect(RaidAmount(GARRISON, garrison.playId, 1)).toBe(1);
    expect(HasSaboteur(GARRISON, garrison.playId, 1)).toBe(true);
  });

  it("the Raid counts for the Ambush attack itself (7 power into a 3/3 → 4 spills over)", async () => {
    const g = game({ boba: true, hand: [GARRISON] });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 0);
    expect(g.state.player2.base.damage).toBe(4);
  });

  it("control: without Boba the same Ambush spills only 3", async () => {
    const g = game({ boba: false, hand: [GARRISON] });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 0);
    expect(g.state.player2.base.damage).toBe(3);
  });

  it("Saboteur is real: the Ambush attack strips the defender's Shield and kills it", async () => {
    const g = game({ boba: true, hand: [GARRISON], enemyShielded: true });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 0);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("control: without Boba the Shield soaks the Ambush attack", async () => {
    const g = game({ boba: false, hand: [GARRISON], enemyShielded: true });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 0);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("a friendly unit WITHOUT Ambush gets nothing", async () => {
    const g = game({ boba: true, hand: [MARINE] });
    await F.playFromHand(g);
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE && u.playId !== find(g, BOBA).playId)!;
    expect(RaidAmount(MARINE, marine.playId, 1)).toBe(0);
    expect(HasSaboteur(MARINE, marine.playId, 1)).toBe(false);
  });

  it("Boba himself, entering with his own Ambush, gains Raid 1 and Saboteur", async () => {
    const g = game({ boba: false, hand: [BOBA] });
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    const boba = find(g, BOBA);
    expect(RaidAmount(BOBA, boba.playId, 1)).toBe(1);
    expect(HasSaboteur(BOBA, boba.playId, 1)).toBe(true);
  });

  it("an ENEMY Ambush unit entering gets nothing from my Boba", async () => {
    const g = game({ boba: true, hand: [] });
    g.state.player2.hand.push({ cardId: GARRISON });
    await g.dispatchAsync(1, "pass-action", {});
    g.state.player2.resources = [];
    for (let i = 0; i < 14; i++) g.state.player2.resources.push({ cardId: MARINE, playId: "@", owner: 2, controller: 2, ready: true, stolen: false });
    await g.playCardFromHandAsync(2, 0);
    if (g.lastDispatchResponse?.resolutionNeeded?.type === "Option") await g.chooseNoAsync(2);
    const theirs = g.state.player2.groundArena.find(u => u.cardId === GARRISON)!;
    expect(RaidAmount(GARRISON, theirs.playId, 2)).toBe(0);
  });

  it("the grant is for this phase only (a Phase effect)", async () => {
    const g = game({ boba: true, hand: [GARRISON] });
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    const fx = g.state.currentEffects.filter(e => e.cardId === "HMW_225");
    expect(fx).toHaveLength(1);
    expect(fx[0].duration).toBe("Phase");
  });
});
