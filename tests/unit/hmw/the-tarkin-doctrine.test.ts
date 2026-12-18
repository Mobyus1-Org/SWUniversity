import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import { Unit } from "@/server/engine/unit";

// HMW_206 The Tarkin Doctrine — Protect and Punish (Upgrade, cost 1, Cunning/Villainy, trait Law) —
//   "Fortify (Attach this to your base, not a unit.)"
//   "Attached base gains: 'When you play a Fortification upgrade: Exhaust an enemy unit.'"
//   "When Played: If you control Grand Moff Tarkin, give an enemy unit –3/–0 for this phase."
//
// The Doctrine's own trait is "Law", so playing it does not trigger the base ability it grants.

const DOCTRINE = Cards.upgrades.hmw.tarkinDoctrine;
const AGENCY = Cards.upgrades.hmw.intelligenceAgency;    // Fortification — also has a When Played
const CANNON = Cards.upgrades.hmw.heavyIonCannon;        // Fortification — When Played: draw a card
const MARINE = Cards.units.sor.battlefieldMarine;        // 3/3 Ground
const CSF = Cards.units.sor.consularSecurityForce;       // 3/7 Ground, no abilities
const WAMPA = Cards.units.sor.wampa;
const TARKIN_LEADER = Cards.leaders.sor.grandMoffTarkin;
const TARKIN_UNIT = Cards.units.sor.grandMoffTarkinUnit;

const up = (cardId: string, owner: 1 | 2) => ({ cardId, playId: "@", owner, controller: owner });

function setup(leader: string = Cards.leaders.sor.directorKrennic) {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP)
    .MyLeader(leader)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, 14)
    .WithActivePlayer(1);
}

const res = (g: GameTestAdapter) => g.lastDispatchResponse?.resolutionNeeded as
  { type?: string; fromPlayIds?: string[] } | undefined;

async function playToBase(g: GameTestAdapter) {
  await g.playCardFromHandAsync(1, 0);
  await g.dispatchAsync(1, "choose-target", { targetPlayIds: ["player1.base"] });
}

const enemyPower = (g: GameTestAdapter, i = 0) => Unit.FromInterface(g.state.player2.groundArena[i]).CurrentPower();

describe("HMW_206 The Tarkin Doctrine — When Played", () => {
  it("with Grand Moff Tarkin as your leader, gives the chosen ENEMY unit –3/–0 for the phase", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      setup(TARKIN_LEADER)
        .WithCardInHandForPlayer(1, DOCTRINE)
        .WithGroundUnitForPlayer(1, MARINE)
        .WithGroundUnitForPlayer(2, CSF)
        .Build(),
    );

    await playToBase(g);

    // Only the enemy unit is offered — never the friendly Marine.
    expect(res(g)?.type).toBe("Target");
    expect(res(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player2.groundArena[0].playId] });

    expect(enemyPower(g)).toBe(0); // 3 – 3
    expect(Unit.FromInterface(g.state.player2.groundArena[0]).CurrentHP()).toBe(7); // –X/–0: HP untouched
    expect(Unit.FromInterface(g.state.player1.groundArena[0]).CurrentPower()).toBe(3);
  });

  it("a Grand Moff Tarkin UNIT counts as well", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      setup()
        .WithCardInHandForPlayer(1, DOCTRINE)
        .WithGroundUnitForPlayer(1, TARKIN_UNIT)
        .WithGroundUnitForPlayer(2, CSF)
        .Build(),
    );

    await playToBase(g);
    expect(res(g)?.type).toBe("Target");
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player2.groundArena[0].playId] });

    expect(enemyPower(g)).toBe(0);
  });

  it("without Grand Moff Tarkin there is no prompt and no debuff — it still attaches", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      setup()
        .WithCardInHandForPlayer(1, DOCTRINE)
        .WithGroundUnitForPlayer(2, CSF)
        .Build(),
    );

    await playToBase(g);

    expect(res(g)).toBeUndefined();
    expect(enemyPower(g)).toBe(3);
    expect((g.state.player1.base.upgrades ?? []).map(u => u.cardId)).toEqual([DOCTRINE]);
  });

  it("with Tarkin but no enemy unit, nothing is asked", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup(TARKIN_LEADER).WithCardInHandForPlayer(1, DOCTRINE).WithGroundUnitForPlayer(1, MARINE).Build());

    await playToBase(g);

    expect(res(g)).toBeUndefined();
    expect((g.state.player1.base.upgrades ?? []).map(u => u.cardId)).toEqual([DOCTRINE]);
  });

  it("the Doctrine is not itself a Fortification, so it never exhausts anything on its own", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInHandForPlayer(1, DOCTRINE).WithGroundUnitForPlayer(2, CSF).Build());

    await playToBase(g);

    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});

describe("HMW_206 The Tarkin Doctrine — attached base: when you play a Fortification, exhaust an enemy unit", () => {
  const attached = () => setup().WithUpgradesOnBaseForPlayer(1, [up(DOCTRINE, 1)]);

  it("playing a Fortification upgrade exhausts the chosen enemy unit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      attached()
        .WithCardInHandForPlayer(1, CANNON)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithGroundUnitForPlayer(1, MARINE)
        .WithGroundUnitForPlayer(2, CSF)
        .Build(),
    );

    await playToBase(g);

    // Mandatory, enemy units only.
    expect(res(g)?.type).toBe("Target");
    expect(res(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player2.groundArena[0].playId] });

    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    // The played Fortification's own When Played (draw) still happened.
    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([WAMPA]);
  });

  it("control: without the Doctrine on the base, playing a Fortification exhausts nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      setup()
        .WithCardInHandForPlayer(1, CANNON)
        .WithCardInDeckForPlayer(1, WAMPA)
        .WithGroundUnitForPlayer(2, CSF)
        .Build(),
    );

    await playToBase(g);

    expect(res(g)).toBeUndefined();
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("with no enemy unit there is nothing to exhaust and no prompt", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(attached().WithCardInHandForPlayer(1, CANNON).WithCardInDeckForPlayer(1, WAMPA).Build());

    await playToBase(g);

    expect(res(g)).toBeUndefined();
    expect((g.state.player1.base.upgrades ?? []).map(u => u.cardId)).toEqual([DOCTRINE, CANNON]);
  });

  it("chains after the played upgrade's own When Played (Intelligence Agency peek, then exhaust)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      attached()
        .WithCardInHandForPlayer(1, AGENCY)
        .WithCardInHandForPlayer(2, WAMPA)
        .WithGroundUnitForPlayer(2, CSF)
        .Build(),
    );

    await playToBase(g);
    expect(res(g)?.type).toBe("PeekHand");
    await g.dispatchAsync(1, "choose-target", { targetIndices: [] }); // decline the discard

    expect(res(g)?.type).toBe("Target");
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player2.groundArena[0].playId] });
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("only the base it is attached to benefits: the opponent's Fortification plays are unaffected", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      attached()
        .WithActivePlayer(2)
        .FillResourcesForPlayer(2, MARINE, 14)
        .WithCardInHandForPlayer(2, CANNON)
        .WithCardInDeckForPlayer(2, WAMPA)
        .WithGroundUnitForPlayer(1, CSF)
        .Build(),
    );

    await g.playCardFromHandAsync(2, 0);
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: ["player2.base"] });

    expect(res(g)).toBeUndefined();
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
