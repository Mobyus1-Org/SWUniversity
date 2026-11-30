import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const CASTER = Cards.units.jtl.shadowCaster;
const TIE_SQUAD = Cards.units.jtl.tieAmbushSquadron;  // WP/WD: create a TIE Fighter token — a countable, prompt-free WD
const TIE_TOKEN = Cards.units.token.tieFighter;
const VANQUISH = Cards.events.sor.vanquish;
const THRAWN = Cards.leaders.jtl.grandAdmiralThrawn;

// JTL_169 Shadow Caster — Just Business: cost 6, 4/7 Space, unique.
//   "When a friendly unit is defeated: You may use all of its “When Defeated” abilities again."
// A reuse of the ORIGINAL defeat's abilities — printed, upgrade-granted and effect-granted alike — not
// a "use" of its own: it is offered only for a real defeat, never to another reuse (Thrawn), and each
// offer is independent, so an ability can be used three times (once, Thrawn, Shadow Caster).
const ties = (g: ReturnType<typeof load>, p: 1 | 2 = 1) =>
  (p === 1 ? g.state.player1 : g.state.player2).spaceArena.filter(u => u.cardId === TIE_TOKEN).length;

// P2 plays Vanquish on `victimPlayId`; P1 (non-active) is the one answering reuse offers.
async function defeatMine(g: ReturnType<typeof load>, victimCardId: string) {
  await g.playCardFromHandAsync(2, 0);
  const idx = [...g.state.player1.groundArena, ...g.state.player1.spaceArena].findIndex(u => u.cardId === victimCardId);
  const inSpace = g.state.player1.spaceArena.some(u => u.cardId === victimCardId);
  if (inSpace) await g.chooseSpaceUnitAsync(1, g.state.player1.spaceArena.findIndex(u => u.cardId === victimCardId));
  else await g.chooseGroundUnitAsync(1, idx);
}
const setup = (leader = Cards.leaders.sor.sabineWren) =>
  board(leader).WithActivePlayer(2).WithCardInHandForPlayer(2, VANQUISH).FillResourcesForPlayer(2, MARINE, 14);

describe("JTL_169 Shadow Caster", () => {
  it("a friendly unit's When Defeated is offered again; Yes uses it a second time", async () => {
    const g = load(setup().WithSpaceUnitForPlayer(1, CASTER).WithSpaceUnitForPlayer(1, TIE_SQUAD).Build());
    await defeatMine(g, TIE_SQUAD);
    expect(ties(g)).toBe(1);                       // the original defeat's token
    expect(F.prompt(g)?.type).toBe("Option");      // Shadow Caster's offer
    await g.chooseYesAsync(1);
    expect(ties(g)).toBe(2);
  });

  it("declining leaves it used once", async () => {
    const g = load(setup().WithSpaceUnitForPlayer(1, CASTER).WithSpaceUnitForPlayer(1, TIE_SQUAD).Build());
    await defeatMine(g, TIE_SQUAD);
    await g.chooseNoAsync(1);
    expect(ties(g)).toBe(1);
  });

  it("control: without Shadow Caster there is no offer", async () => {
    const g = load(setup().WithSpaceUnitForPlayer(1, TIE_SQUAD).Build());
    await defeatMine(g, TIE_SQUAD);
    expect(F.prompt(g)).toBeNull();
    expect(ties(g)).toBe(1);
  });

  it("a unit with NO When Defeated ability is not offered", async () => {
    const g = load(setup().WithSpaceUnitForPlayer(1, CASTER).WithGroundUnitForPlayer(1, MARINE).Build());
    await defeatMine(g, MARINE);
    expect(F.prompt(g)).toBeNull();
  });

  it("an ENEMY unit's When Defeated is not offered to Shadow Caster's controller", async () => {
    const g = load(
      board().WithSpaceUnitForPlayer(1, CASTER).WithSpaceUnitForPlayer(2, TIE_SQUAD)
        .WithCardInHandForPlayer(1, VANQUISH).Build());
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(2, 0);
    expect(F.prompt(g)).toBeNull();
    expect(ties(g, 2)).toBe(1); // P2's own When Defeated, once
    expect(ties(g, 1)).toBe(0);
  });

  it("reuses an UPGRADE-GRANTED When Defeated (Droid Cohort: a Battle Droid token)", async () => {
    const BATTLE_DROID = Cards.units.token.battleDroid;
    const b = setup().WithSpaceUnitForPlayer(1, CASTER).WithGroundUnitForPlayer(1, MARINE)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.twi.droidCohort, 1)]);
    const g = load(b.Build());
    await defeatMine(g, MARINE);
    const droids = () => g.state.player1.groundArena.filter(u => u.cardId === BATTLE_DROID).length;
    expect(droids()).toBe(1);
    await g.chooseYesAsync(1);
    expect(droids()).toBe(2);
  });

  it("reuses an EFFECT-GRANTED When Defeated (In Defense of Kamino: a Clone Trooper token)", async () => {
    const CLONE = Cards.units.token.cloneTrooper;
    const g = load(setup().WithSpaceUnitForPlayer(1, CASTER).WithGroundUnitForPlayer(1, MARINE).Build());
    const marine = g.state.player1.groundArena[0];
    g.state.currentEffects.push({ cardId: "TWI_129", duration: "Phase", affectedPlayer: 1, targetPlayId: marine.playId });
    await defeatMine(g, MARINE);
    const clones = () => g.state.player1.groundArena.filter(u => u.cardId === CLONE).length;
    expect(clones()).toBe(1);
    await g.chooseYesAsync(1);
    expect(clones()).toBe(2);
  });

  it("combat deaths count: a friendly attacker with a When Defeated dies, then is offered again", async () => {
    const g = load(
      board().WithSpaceUnitForPlayer(1, CASTER).WithSpaceUnitForPlayer(1, TIE_SQUAD).WithSpaceUnitForPlayer(2, CASTER)
        .Build());
    const idx = g.state.player1.spaceArena.findIndex(u => u.cardId === TIE_SQUAD);
    await F.attackUnit(g, idx, g.state.player2.spaceArena[0].playId, "space"); // 2/3 into a 4/7: it dies
    expect(ties(g)).toBe(1);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(ties(g)).toBe(2);
  });

  it("is NOT triggered by merely USING a When Defeated without a defeat (Chimaera's When Played)", async () => {
    const CHIMAERA = Cards.units.jtl.chimaera;
    const g = load(
      board(Cards.leaders.sor.darthVader).MyBase(Cards.bases.common.green30HP, 10)
        .WithSpaceUnitForPlayer(1, CASTER).WithSpaceUnitForPlayer(1, TIE_SQUAD).WithCardInHandForPlayer(1, CHIMAERA).Build());
    await F.playFromHand(g);
    // Chimaera asks which friendly unit's When Defeated to use (optional).
    if (F.prompt(g)?.type === "Option") await g.chooseYesAsync(1);
    const pick = g.state.player1.spaceArena.find(u => u.cardId === TIE_SQUAD)!;
    if (F.prompt(g)) await F.pick(g, [pick.playId]);
    expect(ties(g)).toBe(1);                  // used exactly once
    expect(F.prompt(g)).toBeNull();           // and Shadow Caster offered nothing
  });
});

describe("JTL_169 Shadow Caster + JTL_002 Grand Admiral Thrawn", () => {
  const withThrawn = () => load(setup(THRAWN).WithSpaceUnitForPlayer(1, CASTER).WithSpaceUnitForPlayer(1, TIE_SQUAD).Build());

  it("both reuses accepted: the ability is used THREE times (original + Thrawn + Shadow Caster)", async () => {
    const g = withThrawn();
    await defeatMine(g, TIE_SQUAD);
    expect(ties(g)).toBe(1);
    await g.chooseYesAsync(1);   // first reuse offer
    await g.chooseYesAsync(1);   // second reuse offer
    expect(ties(g)).toBe(3);
    expect(g.state.player1.leader.ready).toBe(false); // Thrawn paid by exhausting
  });

  it("the two offers are INDEPENDENT: accept one, decline the other → used twice", async () => {
    const g = withThrawn();
    await defeatMine(g, TIE_SQUAD);
    await g.chooseYesAsync(1);
    await g.chooseNoAsync(1);
    expect(ties(g)).toBe(2);
  });

  it("declining Thrawn's offer still leaves Shadow Caster's (decline, then accept → used twice)", async () => {
    const g = withThrawn();
    await defeatMine(g, TIE_SQUAD);
    await g.chooseNoAsync(1);
    await g.chooseYesAsync(1);
    expect(ties(g)).toBe(2);
    expect(g.state.player1.leader.ready).toBe(true); // Thrawn was never paid
  });

  it("neither reuse is offered another reuse (no 4th use)", async () => {
    const g = withThrawn();
    await defeatMine(g, TIE_SQUAD);
    await g.chooseYesAsync(1);
    await g.chooseYesAsync(1);
    expect(F.prompt(g)).toBeNull();
    expect(ties(g)).toBe(3);
  });

  it("Thrawn sees an UPGRADE-GRANTED When Defeated too (it used to read only printed text)", async () => {
    const b = setup(THRAWN).WithGroundUnitForPlayer(1, MARINE)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.twi.droidCohort, 1)]);
    const g = load(b.Build());
    await defeatMine(g, MARINE);
    await g.chooseYesAsync(1);
    expect(g.state.player1.groundArena.filter(u => u.cardId === Cards.units.token.battleDroid)).toHaveLength(2);
  });
});
