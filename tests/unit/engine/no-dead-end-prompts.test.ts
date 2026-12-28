import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { legalMoves } from "@/server/engine/legal-moves";
import { hydrateGame, processDispatch } from "@/server/engine/dispatch-listener";
import { processPuzzleDispatch } from "@/server/puzzle/puzzle-dispatch";
import { decisionOwner } from "@/server/engine/decision-owner";
import { CardArena, CardTitle } from "@/server/engine/card-db/generated";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import type { ResolutionRequest } from "@/lib/engine/message-types";
import type { Game, GameState } from "@/lib/engine/game";
import type { EngineContext } from "@/server/engine/pending-resolution";
import { answers, dispatch } from "../prompt-answers";
import { Cards } from "../../card-helpers";

// Every card in the database: once a prompt is open nothing but answering it is allowed, so a
// prompt nobody can answer is the end of the game.

const source = fs.readFileSync(path.resolve(__dirname, "../../../src/server/engine/card-db/generated.ts"), "utf8");
const typeMap = source.slice(source.indexOf("const cardType"), source.indexOf("\n};", source.indexOf("const cardType")));
const ofType = (type: string) => [...typeMap.matchAll(new RegExp(`["']?([A-Z0-9]+_[0-9]+)["']?:\\s*["']${type}["']`, "g"))].map(m => m[1]);

const MARINE = Cards.units.sor.battlefieldMarine;
const VEHICLE = Cards.units.ash.atStRaider;

const base = (leader = Cards.leaders.sor.directorKrennic, deployed = false, baseCard = Cards.bases.common.blue30HP, resources = 14) => new GameStateBuilder()
  .MyBase(baseCard).MyLeader(leader, true, deployed, deployed)
  .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
  .FillResourcesForPlayer(1, MARINE, resources).FillResourcesForPlayer(2, MARINE, 14)
  .WithInitiativePlayerBeing(2).WithInitiativeClaimed().WithActivePlayer(1);

/** Nothing in play; and a board with a unit, a Vehicle and a few cards on each side. */
const BOARDS: [string, (b: GameStateBuilder) => GameStateBuilder][] = [
  ["bare", b => b],
  ["full", b => b
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, VEHICLE).WithGroundUnitForPlayer(2, MARINE)
    .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE)],
];

function contextFor(gs: GameState): EngineContext {
  const game: Game = { id: "t", currentGameState: gs, gameStateHistory: [], gameLog: [] };
  hydrateGame(game);
  return { game, pending: null };
}

/** What the puzzle screen can actually send: nothing-selected only where it has a button for it. */
function screenAnswers(request: ResolutionRequest, gs: GameState) {
  const mayBeEmpty = request.type !== "Target" || request.optional || request.needsMultiple;
  const singles = request.type === "Target" && request.fromZones?.includes("Hand")
    ? (request.fromIndices ?? (request.handOwner === 2 ? gs.player2 : gs.player1).hand.map((_, i) => i))
      .map(i => dispatch(request.player ?? 1, "choose-target", { targetZones: ["Hand"], targetPlayers: [request.handOwner ?? 1], targetIndices: [i] }))
    : [];
  return [...singles, ...answers(request, gs)].filter(a => {
    const data = a.dispatchData as { targetPlayIds?: string[]; targetIndices?: number[]; targetZones?: unknown[] };
    const empty = a.dispatchType === "choose-target" && !data.targetPlayIds?.length && !data.targetIndices?.length && !data.targetZones?.length
      && !("spreadDamageAssignments" in data);
    return mayBeEmpty || !empty;
  });
}

/** Answers prompts until none is open. Returns what went wrong, or null. */
function play(start: EngineContext, first: ReturnType<typeof dispatch>, run: typeof processDispatch): string | null {
  let result = run(first, start);
  for (let step = 0; step < 15; step++) {
    const pending = result.context.pending;
    if (!pending) return null;
    const gs = result.context.game.currentGameState;
    if (run === processPuzzleDispatch && decisionOwner(pending, gs) === 2) return `Player 2 prompt left open (${pending.type})`;
    const request = result.response.resolutionNeeded!;
    let next: ReturnType<typeof processDispatch> | undefined;
    for (const answer of screenAnswers(request, gs)) {
      const tried = run(answer, result.context);
      if (!tried.response.invalidAction) { next = tried; break; }
    }
    if (!next) return `no answer to ${pending.type} ${(pending as { cardId?: string }).cardId ?? ""}`;
    result = next;
  }
  return null;
}

/** Runs `attempt`, turning a crash into a finding. A missing CPU entry has its own tests. */
function guarded(label: string, attempt: () => string | null, found: string[]) {
  try {
    const problem = attempt();
    if (problem) found.push(`${label}: ${problem}`);
  } catch (e) {
    const message = (e as Error).message;
    if (!message.startsWith("Puzzle Auto Target not set")) found.push(`${label}: threw ${message}`);
  }
}

const named = (id: string) => `${id} ${CardTitle(id)}`;

describe("no card opens a prompt nobody can answer", () => {
  it("played from hand", () => {
    const found: string[] = [];
    const cards = [...ofType("Unit"), ...ofType("Event"), ...ofType("Upgrade")];
    expect(cards.length).toBeGreaterThan(1000);
    for (const [board, fill] of BOARDS) {
      for (const cardId of cards) {
        guarded(`${named(cardId)} [${board}]`, () => {
          const context = contextFor(fill(base()).WithCardInHandForPlayer(1, cardId).Build());
          const move = legalMoves(context.game.currentGameState, 1).find(m => m.source.zone === "hand");
          return move ? play(context, dispatch(1, move.dispatchType, move.dispatchData), processDispatch) : null;
        }, found);
      }
    }
    expect(found).toEqual([]);
  }, 120_000);

  it("leaders, bases and units in play", () => {
    const found: string[] = [];
    const attempt = (label: string, build: () => GameState, zone: string) => {
      const count = (() => {
        try { return legalMoves(contextFor(build()).game.currentGameState, 1).filter(m => m.source.zone === zone).length; }
        catch { return 0; }
      })();
      for (let i = 0; i < count; i++) {
        guarded(`${label} #${i}`, () => {
          const context = contextFor(build());
          const move = legalMoves(context.game.currentGameState, 1).filter(m => m.source.zone === zone)[i];
          return play(context, dispatch(1, move.dispatchType, move.dispatchData), processDispatch);
        }, found);
      }
    };
    // What the hand holds matters to "play a card from your hand" abilities: an upgrade, or cards
    // there isn't the money for.
    const HANDS: [string, number, (b: GameStateBuilder) => GameStateBuilder][] = [
      ["upgrade in hand", 14, b => b.WithCardInHandForPlayer(1, Cards.upgrades.sor.academyTraining)],
      ["too poor", 1, b => [Cards.units.sor.avenger, Cards.units.sor.wampa, Cards.events.sor.vanquish, Cards.upgrades.sor.academyTraining]
        .reduce((next, c) => next.WithCardInHandForPlayer(1, c), b)],
    ];
    for (const [board, fill] of BOARDS) for (const [held, resources, hand] of HANDS) {
      const label = (id: string) => `${named(id)} [${board}, ${held}]`;
      for (const id of ofType("Leader")) attempt(label(id), () => hand(fill(base(id, false, undefined, resources))).Build(), "leader");
      for (const id of ofType("Base")) attempt(label(id), () => hand(fill(base(undefined, false, id, resources))).Build(), "base");
      for (const id of ofType("Unit")) {
        attempt(label(id), () => {
          const b = hand(fill(base(undefined, false, undefined, resources)));
          return (CardArena(id) === "Space" ? b.WithSpaceUnitForPlayer(1, id) : b.WithGroundUnitForPlayer(1, id)).Build();
        }, "unit");
      }
    }
    expect(found).toEqual([]);
  }, 120_000);

  it("in a puzzle, when the opponent's unit is removed or attacked", () => {
    const found: string[] = [];
    for (const id of ofType("Unit")) {
      const space = CardArena(id) === "Space";
      const build = () => {
        let b = base().WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
          .WithGroundUnitForPlayer(1, VEHICLE).WithSpaceUnitForPlayer(1, Cards.units.sor.avenger)
          .WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE)
          .WithCardInHandForPlayer(2, MARINE);
        b = space ? b.WithSpaceUnitForPlayer(2, id) : b.WithGroundUnitForPlayer(2, id);
        // Only the opponent's side is upgraded, for abilities that go after "an upgrade".
        b = b.WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 2)]);
        b = b.WithSpaceUnitForPlayer(2, Cards.units.sor.avenger)
          .WithUpgradesOnSpaceUnitForPlayer(2, space ? 1 : 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 2)]);
        return b.Build();
      };
      const target = (gs: GameState) => (space ? gs.player2.spaceArena[0] : gs.player2.groundArena[1])?.playId;
      guarded(`${named(id)} [vanquished]`, () => {
        const context = contextFor(build());
        const move = legalMoves(context.game.currentGameState, 1).find(m => m.source.zone === "hand");
        return move ? play(context, dispatch(1, move.dispatchType, move.dispatchData), processPuzzleDispatch) : null;
      }, found);
      guarded(`${named(id)} [attacked]`, () => {
        const context = contextFor(build());
        const gs = context.game.currentGameState;
        const attacker = space ? gs.player1.spaceArena[0] : gs.player1.groundArena[0];
        const first = processPuzzleDispatch(dispatch(1, "initiate-attack", { playId: attacker.playId }), context);
        if (!first.context.pending) return null;
        return play(first.context, dispatch(1, "choose-target", { targetPlayIds: [target(gs)!] }), processPuzzleDispatch);
      }, found);
    }
    expect(found).toEqual([]);
  }, 120_000);
});
