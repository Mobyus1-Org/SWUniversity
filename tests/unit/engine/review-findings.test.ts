import { describe, expect, it } from "vitest";
import { randomUUID } from "crypto";
import { legalMoves } from "@/server/engine/legal-moves";
import { hydrateGame, processDispatch } from "@/server/engine/dispatch-listener";
import { processPuzzleDispatch, resolveAutoOption } from "@/server/puzzle/puzzle-dispatch";
import { decisionOwner } from "@/server/engine/decision-owner";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import type { DispatchData, DispatchType, ResolutionRequest } from "@/lib/engine/message-types";
import type { Game, GameState } from "@/lib/engine/game";
import type { PendingResolution, EngineContext } from "@/server/engine/pending-resolution";
import { board, load, prompt } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

// Cases found by the final review of the legal-moves work.

const MARINE = Cards.units.sor.battlefieldMarine;
const VEHICLE = Cards.units.ash.atStRaider;
const R2D2_PILOT = Cards.units.jtl.r2d2;

function contextFor(gs: GameState): EngineContext {
  const game: Game = { id: "t", currentGameState: gs, gameStateHistory: [], gameLog: [] };
  hydrateGame(game);
  return { game, pending: null };
}
const send = (context: EngineContext, dispatchType: DispatchType, dispatchData: DispatchData, run = processPuzzleDispatch) =>
  run({ dispatchId: randomUUID(), dispatchType, dispatchData, fromPlayer: 1 }, context);
const targetsOf = (r: ReturnType<typeof send>) => (r.response.resolutionNeeded as Extract<ResolutionRequest, { type: "Target" }>).fromPlayIds ?? [];

/** P1 plays Rio Durant and returns P2's unit; P2 may then play it again. */
function rioReturns(unit: string, p1: (b: GameStateBuilder) => GameStateBuilder = b => b) {
  const context = contextFor(p1(board()
    .WithCardInHandForPlayer(1, Cards.units.law.rioDurantBecketts)
    .WithGroundUnitForPlayer(2, unit)
    .WithCardInHandForPlayer(2, MARINE)
    .WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE)).Build());
  const theirs = context.game.currentGameState.player2.groundArena[0].playId;
  let result = send(context, "play-card", { cardId: Cards.units.law.rioDurantBecketts, fromZone: "Hand" });
  if (result.response.resolutionNeeded?.type === "Option") result = send(result.context, "choose-option", { option: "Yes" });
  expect(targetsOf(result)).toContain(theirs);
  return send(result.context, "choose-target", { targetPlayIds: [theirs] });
}

describe("the puzzle CPU never leaves the solver holding its prompt", () => {
  it("takes its Ambush attack at a unit, never at the base it may not hit", () => {
    const out = rioReturns(Cards.units.ash.pathfinderSergeant, b => b.WithGroundUnitForPlayer(1, MARINE));
    expect(out.context.pending).toBeNull();
    expect(out.response.invalidAction).toBeFalsy();
  });

  it.each([
    ["R2-D2 (Full of Solutions)", Cards.units.twi.r2d2FullOfSolutions],
    ["Blue Leader", Cards.units.jtl.blueLeader],
  ])("declines %s's optional When Played when its card comes back", (_name, unit) => {
    const out = rioReturns(unit);
    expect(out.context.pending).toBeNull();
  });

  it("answers No to an optional ability it has no own entry for", () => {
    const gs = board().Build();
    const pending = { type: "ability-option", cardId: Cards.units.jtl.blueLeader, player: 2, helperText: "", continuation: null } as PendingResolution;
    expect(resolveAutoOption(pending, gs)).toEqual({ dispatchType: "choose-option", dispatchData: { option: "No" } });
  });

  it("lets its Overcharged Transport defeat nothing when only its own side is upgraded", () => {
    const context = contextFor(board()
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
      .WithSpaceUnitForPlayer(2, Cards.units.law.overchargedTransport)
      .WithSpaceUnitForPlayer(2, Cards.units.sor.avenger)
      .WithUpgradesOnSpaceUnitForPlayer(2, 1, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 2)])
      .Build());
    const transport = context.game.currentGameState.player2.spaceArena[0].playId;
    const first = send(context, "play-card", { cardId: Cards.events.sor.vanquish, fromZone: "Hand" });
    const out = send(first.context, "choose-target", { targetPlayIds: [transport] });
    expect(out.context.pending && decisionOwner(out.context.pending, out.context.game.currentGameState)).not.toBe(2);
    expect(out.context.game.currentGameState.player2.spaceArena[0].upgrades).toHaveLength(1);
  });
});

describe("a second Pilot", () => {
  const withPilot = () => new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.lukeSkywalker)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithCardInHandForPlayer(1, R2D2_PILOT)
    .WithGroundUnitForPlayer(1, VEHICLE)
    .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.units.jtl.l337, 1)])
    .WithActivePlayer(1);

  it("R2-D2 may join a piloted Vehicle with no resources", async () => {
    const g = load(withPilot());
    expect(legalMoves(g.state, 1).map(m => m.source.zone)).toContain("hand");
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.invalidReason).toBeUndefined();
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
  });
});

describe("a Pilot whose abilities are blanked", () => {
  it("is not offered when it could only be paid for as a Pilot", () => {
    // Piloting costs less than the unit: exactly the Piloting price is ready.
    const gs = new GameStateBuilder()
      .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.lukeSkywalker)
      .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
      .WithCardInHandForPlayer(1, R2D2_PILOT)
      .WithGroundUnitForPlayer(1, VEHICLE)
      .WithGroundUnitForPlayer(2, Cards.units.sec.galenErso)
      .WithActivePlayer(1).Build();
    (gs.player2.groundArena[0] as { namedCardTitle?: string }).namedCardTitle = "R2-D2";
    const context = contextFor(gs);
    const listed = legalMoves(context.game.currentGameState, 1).filter(m => m.source.zone === "hand");
    const accepted = !send(context, "play-card", { cardId: R2D2_PILOT, fromZone: "Hand" }, processDispatch).response.invalidAction;
    expect(listed.length > 0).toBe(accepted);
  });
});
