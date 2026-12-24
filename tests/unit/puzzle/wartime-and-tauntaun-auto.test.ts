import { describe, it, expect } from "vitest";
import { randomUUID } from "crypto";
import { hydratePuzzleGame } from "@/server/puzzle/adapters/puzzle-runtime";
import { processPuzzleDispatch } from "@/server/puzzle/puzzle-dispatch";
import type { EngineContext } from "@/server/engine/pending-resolution";
import type { Game } from "@/lib/engine/game";
import { Cards } from "../../card-helpers";

// What the opponent answers in a puzzle for TS26_66 Wartime Pirate (the solver attacks into the
// prompt), TS26_54 Wartime Mercenaries and LOF_064 Tauntaun (their When Defeated, when the solver
// kills them).

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const BIG = Cards.units.hmw.coastalCatamarans;

type U = { cardId: string; damage?: number };

function ctx(p1: U[], p2: U[]): EngineContext {
  const arena = (units: U[], owner: 1 | 2) => units.map(u => ({
    cardId: u.cardId, playId: "@", owner, controller: owner, ready: true, damage: u.damage ?? 0, upgrades: [], captives: [],
  }));
  const side = (units: U[], owner: 1 | 2) => ({
    base: { cardId: "SOR_023", damage: 0, epicActionUsed: false },
    leader: { cardId: "SOR_005", ready: true, deployed: false, epicActionUsed: false },
    groundArena: arena(units, owner), spaceArena: [], resources: [], discard: [], deck: [], hand: [],
    supplemental: { creditTokens: 0, forceToken: false },
  });
  const raw = {
    activePlayer: 1, gamePhase: "ActionPhase", nextPlayId: 1, currentRound: 1,
    initiativePlayer: 1, initiativeClaimed: true,
    player1: side(p1, 1), player2: side(p2, 2), currentEffects: [], triggerBag: [],
  };
  const game: Game = { id: randomUUID(), currentGameState: hydratePuzzleGame(raw as never), gameStateHistory: [], gameLog: [] };
  return { game, pending: null };
}

function send(context: EngineContext, type: string, data: Record<string, unknown>) {
  return processPuzzleDispatch(
    { dispatchId: randomUUID(), dispatchType: type as never, dispatchData: data as never, fromPlayer: 1 }, context);
}

/** P1's first ground unit attacks P2's first ground unit, or P2's base when there is none. */
function attack(context: EngineContext) {
  const state = context.game.currentGameState;
  const first = send(context, "initiate-attack", { playId: state.player1.groundArena[0].playId });
  const defender = first.context.game.currentGameState.player2.groundArena[0];
  return send(first.context, "choose-target",
    defender ? { targetPlayIds: [defender.playId] } : { targetZones: ["Base"], targetPlayers: [2] });
}

const state = (r: ReturnType<typeof send>) => r.context.game.currentGameState;

describe("opponent choices in puzzles", () => {
  it("TS26_66: the opponent's 1 damage goes on the solver's strongest unit", () => {
    const out = attack(ctx([{ cardId: Cards.units.ts26.wartimePirate }, { cardId: BIG }], []));
    expect(state(out).player1.groundArena.map(u => u.damage)).toEqual([0, 1]);
    expect(state(out).player2.base.damage).toBe(4);
  });

  it("TS26_54: your Mercenaries die and the opponent gives the Experience token to their strongest unit", () => {
    const out = attack(ctx([{ cardId: Cards.units.ts26.wartimeMercenaries }], [{ cardId: BIG }, { cardId: MARINE }]));
    expect(state(out).player2.groundArena.map(u => u.upgrades.length)).toEqual([1, 0]);
    expect(out.context.pending).toBeNull();
  });

  it("TS26_54: when THEIR Mercenaries die the choice is yours", () => {
    const out = attack(ctx([{ cardId: BIG }], [{ cardId: Cards.units.ts26.wartimeMercenaries }]));
    expect(out.context.pending).toMatchObject({ cardId: "TS26_54", player: 1 });
  });

  it("LOF_064: the opponent shields their strongest damaged non-Vehicle unit", () => {
    const out = attack(ctx([{ cardId: BIG }], [{ cardId: Cards.units.lof.tauntaun }, { cardId: CSF, damage: 1 }]));
    expect(state(out).player2.groundArena[0].upgrades.map(u => u.cardId)).toEqual([Cards.upgrades.token.shield]);
    expect(out.context.pending).toBeNull();
  });

  it("LOF_064: with no damaged unit of their own they decline", () => {
    const out = attack(ctx([{ cardId: BIG, damage: 1 }], [{ cardId: Cards.units.lof.tauntaun }]));
    expect(state(out).player1.groundArena[0].upgrades).toHaveLength(0);
    expect(out.context.pending).toBeNull();
  });
});
