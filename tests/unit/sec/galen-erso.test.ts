import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.galenErso;
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { HasGrit } from "@/server/engine/card-db/keyword-dictionaries.ts/grit";
import { playCost, effectiveSmuggleCost } from "@/server/engine/card-playability";
import { UsableCreditTokens } from "@/server/engine/core-functions";
/** P1 has just played Galen and named `title`; it is P2's turn. */
async function named(title: string, b = F.board()) {
  const g = F.load(b.WithCardInHandForPlayer(1, C));
  await g.playCardFromHandAsync(1, g.state.player1.hand.findIndex(c => c.cardId === C));
  await F.pick(g, 1, title);
  return g;
}
import { CardTitle } from "@/server/engine/card-db/generated";
import { NameBlanked } from "@/server/engine/named-cards";

describe("SEC_046 Galen Erso", () => {
  it("strips keywords from the opponent's named units only", async () => {
    const g = await named("Cloud City Wing Guard", F.board().WithGroundUnitForPlayer(2, Cards.units.sor.cloudCityWingGuard).WithGroundUnitForPlayer(1, Cards.units.sor.cloudCityWingGuard));
    const theirs = g.state.player2.groundArena[0], mine = g.state.player1.groundArena[0];
    expect(HasSentinel(theirs.cardId, theirs.playId, 2)).toBe(false);
    expect(HasSentinel(mine.cardId, mine.playId, 1)).toBe(true);
  });

  it("ends when Galen leaves play", async () => {
    const g = await named("Cloud City Wing Guard", F.board().WithGroundUnitForPlayer(2, Cards.units.sor.cloudCityWingGuard));
    g.state.player1.groundArena = [];
    expect(HasSentinel(Cards.units.sor.cloudCityWingGuard, g.state.player2.groundArena[0].playId, 2)).toBe(true);
  });

  it("makes a named event do nothing", async () => {
    const g = await named("I Am the Senate", F.board().WithCardInHandForPlayer(2, Cards.events.sec.iAmTheSenate));
    await g.playCardFromHandAsync(2, 0);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(F.ids(g.state.player2.discard)).toEqual([Cards.events.sec.iAmTheSenate]);
  });

  it("denies a named base its Epic Action", async () => {
    const g = await named("Security Complex", F.board().TheirBase(Cards.bases.sor.securityComplex).WithGroundUnitForPlayer(2, MARINE));
    await g.useBaseAbilityAsync(2);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(g.state.player2.base.epicActionUsed).toBeFalsy();
  });

  it("denies a named Force base its Force", async () => {
    const g = await named("Starlight Temple", F.board().TheirBase(Cards.bases.lof.starlightTemple).WithGroundUnitForPlayer(2, Cards.units.sor.obiWanKenobi));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    expect(g.state.player2.supplemental.forceToken).toBeFalsy();
  });

  it("denies a named unit its Bounty", async () => {
    const g = await named("Hylobon Enforcer", F.board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, Cards.units.shd.hylobonEnforcer, true, 3).WithCardInDeckForPlayer(1, MARINE));
    await g.dispatchAsync(2, "pass-action", {});
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)).toBeUndefined();
    expect(g.state.player1.hand).toHaveLength(0);
  });

  it("makes a named Piloting card a unit only", async () => {
    const g = await named("Interceptor Ace", F.board().WithSpaceUnitForPlayer(2, Cards.units.sor.tieLnFighter).WithCardInHandForPlayer(2, Cards.units.jtl.interceptorAce));
    await g.playCardFromHandAsync(2, 0);
    expect(F.ids(g.state.player2.groundArena)).toEqual([Cards.units.jtl.interceptorAce]);
  });

  it("stops a named card being smuggled", async () => {
    const g = await named(CardTitle(Cards.units.shd.vigilantPursuitCraft), F.board().FillResourcesForPlayer(2, Cards.units.shd.vigilantPursuitCraft, 1));
    expect(effectiveSmuggleCost(g.state, 2, g.state.player2.resources.find(r => r.cardId === Cards.units.shd.vigilantPursuitCraft)!)).toBeNull();
  });

  it("removes a named Shield token's prevention", async () => {
    const g = await named("Shield", F.board().WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, CSF).WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(Cards.upgrades.token.shield, 2)]));
    await g.dispatchAsync(2, "pass-action", {});
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("removes a named upgrade's granted keyword but keeps its stats", async () => {
    const g = await named(CardTitle(Cards.upgrades.law.veiledStrength), F.board().WithGroundUnitForPlayer(2, MARINE)
      .WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(Cards.upgrades.law.veiledStrength, 2)]));
    const host = g.state.player2.groundArena[0];
    expect(HasGrit(MARINE, host.playId, 2)).toBe(false);
  });

  it("stops the opponent's named Credit tokens paying", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    g.state.player2.supplemental.creditTokens = 2;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, "Credit");
    expect(UsableCreditTokens(g.state, 2)).toBe(0);
  });

  it("removes a named card's own cost reduction", async () => {
    const g = await named("Volunteer Soldier", F.board().WithGroundUnitForPlayer(2, Cards.units.sec.imperialDarkTrooper).WithCardInHandForPlayer(2, Cards.units.sor.volunteerSoldier));
    const b = F.load(F.board().WithGroundUnitForPlayer(2, Cards.units.sec.imperialDarkTrooper));
    expect(playCost(g.state, 2, Cards.units.sor.volunteerSoldier)).toBe(playCost(b.state, 2, Cards.units.sor.volunteerSoldier) + 1);
  });

  it("never blanks a leader", async () => {
    const g = await named("Director Krennic");
    expect(NameBlanked(g.state, g.state.player1.leader.cardId, 2)).toBe(false);
    expect(NameBlanked(g.state, MARINE, 2)).toBe(false);
  });

  it("silences a named unit's When Played that hits the whole board", async () => {
    const rancor = Cards.units.shd.wildRancor;
    const g = await named("Wild Rancor", F.board().WithGroundUnitForPlayer(1, CSF).WithCardInHandForPlayer(2, rancor));
    await g.playCardFromHandAsync(2, 0);
    expect(F.ids(g.state.player2.groundArena)).toEqual([rancor]);
    expect(g.state.player1.groundArena.map(u => [u.cardId, u.damage])).toEqual([[CSF, 0], [C, 0]]);
  });
});
