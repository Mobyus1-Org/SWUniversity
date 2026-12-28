import { describe, it, expect, afterEach } from "vitest";
import { hydratePuzzleGame, type RawPuzzleGameState } from "@/server/puzzle/adapters/puzzle-runtime";
import { GetGame, SetGame } from "@/server/engine/core-functions";
import { CardIsPlayable, DiscardPlayableCards, ResourceIsSmuggleable } from "@/server/engine/card-playability";
import { Cards } from "../../card-helpers";

// QA (Mcbober, "You May Fire When Ready"): deploying Grand Moff Tarkin with a Pilot card in hand
// crashed the puzzle page. PuzzlesPage computes which hand cards are playable at RENDER time, in
// the browser, where the engine's ambient game (SetGame) is never set. A Pilot card asks
// PilotingEligibleVehicles → TraitContains for every friendly unit, and a deployed leader unit
// (Tarkin → The Death Star) answers through LeaderShowsUnitSide → GetLeaderForPlayer, which threw
// "Game not found". Nothing else in the hand reaches that code, and before the deploy no leader
// unit is on the board, which is why it only broke on deploy with a Pilot in hand.
//
// The page now takes what is playable from the engine's legalMoves. These queries must still work
// with no ambient game set, since anything may call them.

const TARKIN = Cards.leaders.hmw.grandMoffTarkin;
const VADER_PILOT = Cards.units.jtl.darthVaderScourgeOfSquadrons; // Piloting 3
const MARINE = Cards.units.sor.battlefieldMarine;

const unit = (cardId: string, player: 1 | 2) => ({
  cardId, playId: "@", owner: player, controller: player, ready: true, damage: 0, upgrades: [], captives: [],
});

function puzzleWithDeployedTarkinAndPilotInHand() {
  const side = (leader: string, extra: Record<string, unknown> = {}) => ({
    base: { cardId: Cards.bases.common.green30HP, damage: 0, epicActionUsed: false },
    leader: { cardId: leader, ready: true, deployed: false, epicActionUsed: false },
    groundArena: [], spaceArena: [], resources: Array.from({ length: 10 }, () => ({ cardId: MARINE, playId: "@", owner: 1, controller: 1, ready: true })),
    discard: [], hand: [], deck: [{ cardId: MARINE }],
    supplemental: {},
    ...extra,
  });
  return hydratePuzzleGame({
    activePlayer: 1, gamePhase: 0, currentRound: 1, initiativePlayer: 1, initiativeClaimed: false,
    player1: side(TARKIN, {
      leader: { cardId: TARKIN, ready: true, deployed: true, epicActionUsed: true },
      spaceArena: [unit(TARKIN, 1)],
      hand: [{ cardId: VADER_PILOT }],
    }),
    player2: side(Cards.leaders.sor.sabineWren),
  } as unknown as RawPuzzleGameState);
}

describe("client-side playability does not need the engine's ambient game", () => {
  afterEach(() => SetGame(null));

  it("a Pilot in hand beside a deployed leader unit is evaluated, not thrown on", () => {
    const state = puzzleWithDeployedTarkinAndPilotInHand();
    SetGame(null); // the browser never sets it

    expect(() => CardIsPlayable(state, 1, VADER_PILOT)).not.toThrow();
  });

  it("the discard and smuggle checks the page also runs are safe the same way", () => {
    const state = puzzleWithDeployedTarkinAndPilotInHand();
    SetGame(null);

    expect(() => DiscardPlayableCards(state, 1)).not.toThrow();
    expect(() => ResourceIsSmuggleable(state, 1, state.player1.resources[0])).not.toThrow();
  });

  it("leaves no ambient game behind", () => {
    const state = puzzleWithDeployedTarkinAndPilotInHand();
    SetGame(null);

    CardIsPlayable(state, 1, VADER_PILOT);

    expect(GetGame()).toBeNull();
  });

  it("does not replace an ambient game the server already set", () => {
    const state = puzzleWithDeployedTarkinAndPilotInHand();
    const server = { id: "server", currentGameState: state, gameStateHistory: [], gameLog: [] };
    SetGame(server);

    CardIsPlayable(state, 1, VADER_PILOT);

    expect(GetGame()).toBe(server);
  });
});
