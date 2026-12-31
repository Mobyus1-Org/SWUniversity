import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { legalMoves } from "@/server/engine/legal-moves";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { GameTestAdapter } from "../game-test-adapter";
import * as F from "../priority-fixtures";

// ASH_245 Eye of Sion (Unit 5/8 Space, cost 7)
// "Action [Exhaust]: Search the top 8 cards of your deck for a unit that costs the same as or less
//  than this unit's power. Play it for free. It enters play ready."

const EYE = Cards.units.ash.eyeOfSion;
const MARINE = Cards.units.sor.battlefieldMarine; // cost 2
const WAMPA = Cards.units.sor.wampa; // cost 4
const SPEEDER = Cards.units.sor.snowspeeder; // cost 5 — exactly Eye's power
const GLADIATOR = Cards.units.sor.gladiatorStarDestroyer; // cost 6
const EVENT = Cards.events.sor.resupply; // cost 3, not a unit
const BURIED = Cards.units.sor.consularSecurityForce; // left below the top 8

/** Eye of Sion in play over a deck whose top card is the FIRST of `top`, with BURIED beneath them. */
function load(top: string[], upgrades: string[] = [], extra: (b: GameStateBuilder) => GameStateBuilder = b => b): GameTestAdapter {
  const b = F.board().WithSpaceUnitForPlayer(1, EYE).WithCardInDeckForPlayer(1, BURIED);
  for (const cardId of [...top].reverse()) b.WithCardInDeckForPlayer(1, cardId);
  if (upgrades.length > 0)
    b.WithUpgradesOnSpaceUnitForPlayer(1, 0, upgrades.map(cardId => ({ cardId, playId: "@", owner: 1, controller: 1 })));
  return F.load(extra(b));
}

const FULL = [MARINE, WAMPA, SPEEDER, GLADIATOR, EVENT, MARINE, EVENT, WAMPA];

const useEye = (g: GameTestAdapter) =>
  g.dispatchAsync(1, "use-ability", { cardId: EYE, playId: g.state.player1.spaceArena[0].playId });

type Search = { type: string; choices: Array<{ tempId: string; cardId: string }> };
const offered = (g: GameTestAdapter) => (g.lastDispatchResponse?.resolutionNeeded as Search | undefined)?.choices ?? [];

async function take(g: GameTestAdapter, cardId: string) {
  const choice = offered(g).find(c => c.cardId === cardId);
  expect(choice, `${cardId} is offered`).toBeTruthy();
  await g.chooseDeckSearchAsync(1, [choice!.tempId]);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
}

const readyResources = (g: GameTestAdapter) => g.state.player1.resources.filter(r => r.ready).length;
/** The deck from the top down. */
const deck = (g: GameTestAdapter) => [...g.state.player1.deck].reverse().map(c => c.cardId);

describe("ASH_245 Eye of Sion", () => {
  it("offers the units in the top 8 that cost its power or less", async () => {
    const g = load(FULL);
    await useEye(g);
    expect(offered(g).map(c => c.cardId).sort()).toEqual([MARINE, MARINE, SPEEDER, WAMPA, WAMPA].sort());
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });

  it("plays the chosen unit for free and ready, and bottoms the rest", async () => {
    const g = load(FULL);
    const before = readyResources(g);
    await useEye(g);
    await take(g, WAMPA);

    const wampa = g.state.player1.groundArena[0];
    expect([wampa.cardId, wampa.ready]).toEqual([WAMPA, true]);
    expect(readyResources(g)).toBe(before);
    expect(deck(g)).toHaveLength(8);
    expect(deck(g)[0]).toBe(BURIED);
    expect(g.state.activePlayer).toBe(2);
    expect(g.state.roundState.cardsPlayedThisPhase.map(c => c.cardId)).toEqual([WAMPA]);
  });

  it("reaches costs up to its current power, not its printed power", async () => {
    const g = load(FULL, [Cards.upgrades.token.experience]);
    await useEye(g);
    await take(g, GLADIATOR);
    expect(g.state.player1.spaceArena.map(u => u.cardId)).toEqual([EYE, GLADIATOR]);
  });

  it("may take nothing, leaving all 8 on the bottom", async () => {
    const g = load(FULL);
    await useEye(g);
    await g.chooseDeckSearchAsync(1, []);

    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(deck(g)).toHaveLength(9);
    expect(deck(g)[0]).toBe(BURIED);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });

  it("still bottoms the searched cards when none of them can be taken", async () => {
    const g = load([GLADIATOR, EVENT, EVENT, GLADIATOR, EVENT, EVENT, GLADIATOR, EVENT]);
    await useEye(g);

    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
    expect(F.prompt(g)).toBeUndefined();
    expect(deck(g)).toHaveLength(9);
    expect(deck(g)[0]).toBe(BURIED);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
    expect(g.state.activePlayer).toBe(2);
  });

  it("can't be used while exhausted", async () => {
    const g = load(FULL);
    g.state.player1.spaceArena[0].ready = false;
    const uses = legalMoves(g.state, 1, null).filter(m => "playId" in m.dispatchData && m.dispatchType === "use-ability");
    expect(uses).toEqual([]);
    await useEye(g);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(deck(g)[0]).toBe(MARINE);
  });

  it("resolves the played unit's When Played", async () => {
    const vWing = Cards.units.sor.patrollingVWing; // When Played: draw a card
    const g = load([vWing, EVENT, EVENT, EVENT, EVENT, EVENT, EVENT, EVENT]);
    await useEye(g);
    await take(g, vWing);
    expect(g.state.player1.hand.map(c => c.cardId)).toEqual([BURIED]);
  });

  it("gives the played unit its Shield", async () => {
    const shielded = Cards.units.jtl.directorKrennicVerge;
    const g = load([shielded]);
    await useEye(g);
    await take(g, shielded);
    expect(g.state.player1.groundArena[0].upgrades.map(u => u.cardId)).toEqual([Cards.upgrades.token.shield]);
  });

  it("plays a Piloting unit as a unit", async () => {
    const martez = Cards.units.jtl.traceMartez;
    const g = load([martez]);
    await useEye(g);
    await take(g, martez);
    expect(g.state.player1.groundArena.map(u => u.cardId)).toEqual([martez]);
    expect(g.state.player1.spaceArena[0].upgrades).toEqual([]);
  });

  it("offers the played unit its Ambush, and passes the turn once after it", async () => {
    const lackeys = Cards.units.sor.syndicateLackeys; // 5/4, cost 5 — Ambush
    const g = load([lackeys], [], b => b.WithGroundUnitForPlayer(2, MARINE));
    await useEye(g);
    await take(g, lackeys);
    await F.yes(g, 1);
    if (F.prompt(g)) await F.pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(F.prompt(g)).toBeUndefined();
    expect(g.state.activePlayer).toBe(2);
  });
});

