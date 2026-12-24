import { describe, it, expect } from "vitest";
import { randomUUID } from "crypto";
import { hydratePuzzleGame } from "@/server/puzzle/adapters/puzzle-runtime";
import { processPuzzleDispatch } from "@/server/puzzle/puzzle-dispatch";
import type { EngineContext } from "@/server/engine/pending-resolution";
import type { Game } from "@/lib/engine/game";
import { Cards } from "../../card-helpers";

// LOF_177 Time of Crisis: "Each player chooses a unit they control." In a puzzle, P2's choice is automatic.
const MARINE = Cards.units.sor.battlefieldMarine;  // 3/3, cost 2 — dies to 3
const CSF = Cards.units.sor.consularSecurityForce; // 3/7, cost 4 — survives 3

const unitRaw = (owner: 1 | 2, cardId: string) => ({
  cardId, playId: "@", owner, controller: owner, ready: true, damage: 0, upgrades: [], captives: [],
});

function ctx(p2Ground: string[], p1Ground: string[] = []): EngineContext {
  const side = (owner: 1 | 2, ground: string[], hand: string[]) => ({
    base: { cardId: "SOR_023", damage: 0, epicActionUsed: false },
    leader: { cardId: Cards.leaders.sor.sabineWren, ready: true, deployed: false, epicActionUsed: false },
    groundArena: ground.map(c => unitRaw(owner, c)), spaceArena: [],
    resources: Array(20).fill(null).map(() => ({ cardId: "SOR_059", playId: "@", owner, controller: owner, ready: true })),
    discard: [], deck: [], hand: hand.map(cardId => ({ cardId })),
    supplemental: { creditTokens: 0, forceToken: false },
  });
  const gs = hydratePuzzleGame({
    activePlayer: 1, gamePhase: "ActionPhase", nextPlayId: 1, currentRound: 1, initiativePlayer: 1, initiativeClaimed: true,
    player1: side(1, p1Ground, [Cards.events.lof.timeOfCrisis]), player2: side(2, p2Ground, []),
    currentEffects: [], triggerBag: [],
  } as never);
  const game: Game = { id: randomUUID(), currentGameState: gs, gameStateHistory: [], gameLog: [] };
  return { game, pending: null };
}

const play = (context: EngineContext) => processPuzzleDispatch({
  dispatchId: randomUUID(), dispatchType: "play-card", fromPlayer: 1,
  dispatchData: { cardId: Cards.events.lof.timeOfCrisis, fromZone: "Hand" },
}, context);

describe("LOF_177 Time of Crisis in a puzzle", () => {
  it("P2 saves the most expensive unit that would otherwise die", () => {
    const { context } = play(ctx([CSF, MARINE]));
    expect(context.game.currentGameState.player2.groundArena.map(u => [u.cardId, u.damage])).toEqual([[CSF, 3], [MARINE, 0]]);
  });
});

describe("P2's When Defeated offers in a puzzle", () => {
  it("Senate Warden discloses and gives the Experience to their sturdiest unit", () => {
    const context = ctx([Cards.units.sec.senateWarden, CSF], [CSF]);
    context.game.currentGameState.player2.hand.push({ cardId: CSF });
    const gs = context.game.currentGameState;
    const attacked = processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: "initiate-attack", fromPlayer: 1,
      dispatchData: { playId: gs.player1.groundArena[0].playId } }, context);
    const after = processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: "choose-target", fromPlayer: 1,
      dispatchData: { targetPlayIds: [gs.player2.groundArena[0].playId] } }, attacked.context);
    expect(after.context.game.currentGameState.player2.groundArena.map(u => u.upgrades.length)).toEqual([1]);
  });
});

describe("TWI_238 Merciless Contest in a puzzle", () => {
  it("P2 gives up their cheapest unit", () => {
    const context = ctx([CSF, MARINE], [CSF]);
    context.game.currentGameState.player1.hand[0].cardId = "TWI_238";
    const played = processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: "play-card", fromPlayer: 1,
      dispatchData: { cardId: "TWI_238", fromZone: "Hand" } }, context);
    const after = processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: "choose-target", fromPlayer: 1,
      dispatchData: { targetPlayIds: [played.context.game.currentGameState.player1.groundArena[0].playId] } }, played.context);
    expect(after.context.game.currentGameState.player2.groundArena.map(u => u.cardId)).toEqual([CSF]);
  });
});

describe("SHD_227 Look the Other Way in a puzzle", () => {
  it("P2 pays to keep the unit ready", () => {
    const context = ctx([CSF], []);
    context.game.currentGameState.player1.hand[0].cardId = "SHD_227";
    const played = processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: "play-card", fromPlayer: 1,
      dispatchData: { cardId: "SHD_227", fromZone: "Hand" } }, context);
    const after = processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: "choose-target", fromPlayer: 1,
      dispatchData: { targetPlayIds: [played.context.game.currentGameState.player2.groundArena[0].playId] } }, played.context);
    expect(after.context.game.currentGameState.player2.groundArena[0].ready).toBe(true);
  });
});
