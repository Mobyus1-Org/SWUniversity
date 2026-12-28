import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import { LeaderAbilitiesIgnored } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";

// Every "loses abilities" card, checked against the puzzle case: switching off Sentinel so that the
// base behind it can be attacked — and the places a lost ability could still leak through.
const GUARD = Cards.units.sor.cloudCityWingGuard; // Sentinel
const MARINE = Cards.units.sor.battlefieldMarine;

type G = ReturnType<typeof F.load>;
const guard = (g: G) => g.state.player2.groundArena[0];
const sentinel = (g: G) => HasSentinel(GUARD, guard(g).playId, 2);
const canHitBase = async (g: G) => {
  const attacker = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
  attacker.ready = true;
  g.state.activePlayer = 1;
  await F.attack(g, 1, attacker.playId, "base");
  return !g.lastDispatchResponse?.invalidAction && g.state.player2.base.damage > 0;
};
const board = () => F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, GUARD);

describe("abilities lost: a Sentinel is switched off", () => {
  it("starts on, and blocks the base", () => {
    const g = F.load(board());
    expect(sentinel(g)).toBe(true);
  });

  it("SEC_046 Galen Erso", async () => {
    const g = F.load(board().WithCardInHandForPlayer(1, Cards.units.sec.galenErso));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, "Cloud City Wing Guard");
    expect(sentinel(g)).toBe(false);
    expect(await canHitBase(g)).toBe(true);
  });

  it("LAW_132 The Tree Remembers", async () => {
    const g = F.load(board().WithCardInHandForPlayer(1, Cards.events.law.theTreeRemembers));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, guard(g).playId);
    // It costs 3, so it is defeated as well.
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("SEC_185 Screeching TIE Fighter", async () => {
    const g = F.load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.screechingTieFighter));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.yes(g, 1);
    await F.pick(g, 1, guard(g).playId);
    expect(sentinel(g)).toBe(false);
    await g.dispatchAsync(2, "pass-action", {});
    g.state.player2.base.damage = 0;
    expect(await canHitBase(g)).toBe(true);
  });

  for (const [name, effect] of [["JTL_018 Kazuda Xiono", "JTL_018"], ["LAW_132 The Tree Remembers", "LAW_132"]] as const) {
    it(`${name} keeps applying after the unit changes sides`, () => {
      const g = F.load(board().WithCurrentEffect({ cardId: effect, duration: "Round", affectedPlayer: 2, targetPlayId: "1" }));
      const unit = g.state.player2.groundArena[0];
      g.state.currentEffects[0].targetPlayId = unit.playId;
      expect(sentinel(g)).toBe(false);
      g.state.currentEffects[0].affectedPlayer = 1;
      expect(sentinel(g)).toBe(false);
    });
  }

  it("an Imprisoned Sentinel is off", () => {
    const g = F.load(board().WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(Cards.upgrades.shd.imprisoned, 1)]));
    expect(sentinel(g)).toBe(false);
  });
});

describe("abilities lost: nothing leaks from the unit that lost them", () => {
  const silence = (g: G, playId: string) =>
    g.state.currentEffects.push({ cardId: "JTL_018", duration: "Round", affectedPlayer: 2, targetPlayId: playId });

  it("a silenced General Dodonna stops buffing Rebels", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, Cards.units.sor.generalDodonna));
    const [marine, dodonna] = g.state.player2.groundArena;
    expect(F.power(marine)).toBe(4);
    silence(g, dodonna.playId);
    expect(F.power(marine)).toBe(3);
    expect(Unit.FromInterface(marine).TotalHP()).toBe(3);
  });

  it("a silenced LAW_233 Galen Erso stops handing out Saboteur", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, Cards.units.law.galenErso));
    const marine = g.state.player1.groundArena[0];
    expect(HasSaboteur(MARINE, marine.playId, 1)).toBe(true);
    silence(g, g.state.player2.groundArena[0].playId);
    expect(HasSaboteur(MARINE, marine.playId, 1)).toBe(false);
  });

  it("a silenced Brain Invaders stops silencing leaders", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(2, Cards.units.twi.brainInvaders));
    expect(LeaderAbilitiesIgnored()).toBe(true);
    silence(g, g.state.player2.groundArena[0].playId);
    expect(LeaderAbilitiesIgnored()).toBe(false);
  });

  it("Brain Invaders turns off a deployed leader's abilities", () => {
    const g = F.load(F.board().TheirLeader(Cards.leaders.sor.darthVader, true, true).WithGroundUnitForPlayer(2, Cards.leaders.sor.darthVader).WithGroundUnitForPlayer(1, Cards.units.twi.brainInvaders));
    expect(Unit.FromInterface(g.state.player2.groundArena[0]).LostAbilities()).toBe(true);
  });
});
