import { afterEach, describe, expect, it, vi } from "vitest";
import { legalMoves } from "@/server/engine/legal-moves";
import { hydrateGame, processDispatch } from "@/server/engine/dispatch-listener";
import { ActionAbilities } from "@/server/engine/actions/action-ability";
import { mayUseUnit } from "@/server/engine/move-checks";
import { WithAmbientGame } from "@/server/engine/core-functions";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import type { DispatchData, DispatchType, GameDispatch, ResolutionRequest } from "@/lib/engine/message-types";
import type { PlayerId } from "@/lib/engine/core-models";
import type { Game, GameState } from "@/lib/engine/game";
import type { EngineContext } from "@/server/engine/pending-resolution";
import { board } from "../priority-fixtures";
import { Cards } from "../../card-helpers";
import { answers, dispatch } from "../prompt-answers";

// The list and the handlers must agree: every listed move is accepted, and nothing else is.

const MARINE = Cards.units.sor.battlefieldMarine;
const PILOT = Cards.units.jtl.l337;
const VEHICLE = Cards.units.ash.atStRaider;
const SENTINEL = Cards.units.sor.cloudCityWingGuard;
const EXPLOIT = Cards.units.twi.droidekaSecurity;
const SMUGGLE = Cards.units.shd.lomPyke;
const UPGRADE = Cards.upgrades.sor.academyTraining;
const EVENT = Cards.events.sor.vanquish;

function contextFor(gs: GameState): EngineContext {
  const game: Game = { id: "t", currentGameState: gs, gameStateHistory: [], gameLog: [] };
  hydrateGame(game);
  return { game, pending: null };
}

/** Every top-level dispatch a client could try from this state. */
function candidates(gs: GameState, player: PlayerId): GameDispatch[] {
  const me = player === 1 ? gs.player1 : gs.player2;
  const send = (t: DispatchType, d: DispatchData = {}) => dispatch(player, t, d);
  return [
    ...[...new Set(me.hand.map(c => c.cardId))].map(cardId => send("play-card", { cardId, fromZone: "Hand" })),
    ...[...gs.player1.discard, ...gs.player2.discard].map(c => send("play-card", { cardId: c.cardId, fromZone: "Discard", playId: c.playId })),
    ...me.resources.map(r => send("play-smuggle", { playId: r.playId })),
    ...[gs.player1, gs.player2].flatMap(p => [...p.groundArena, ...p.spaceArena]).map(u => send("initiate-attack", { playId: u.playId })),
    send("use-ability", { cardId: me.leader.cardId }),
    send("use-ability", { cardId: me.leader.cardId, deployLeader: true, epicAction: true }),
    send("use-ability", { cardId: me.base.cardId }),
    ...[...gs.player1.base.upgrades ?? [], ...gs.player2.base.upgrades ?? []]
      .map(u => send("use-ability", { cardId: u.cardId, playId: u.playId })),
    ...[gs.player1, gs.player2].flatMap(p => [...p.groundArena, ...p.spaceArena]).flatMap(u => {
      // ActionAbilities only answers for units you may act with.
      const ids = WithAmbientGame(gs, () => mayUseUnit(u, player) ? ActionAbilities(u.cardId, player, u.playId) : []);
      return [...new Set([u.cardId, ...ids])].map(cardId => send("use-ability", { cardId, playId: u.playId }));
    }),
    send("claim-initiative"),
    send("pass-action"),
    ...me.hand.map((_, handIndex) => send("regroup-resource", { handIndex })),
    send("pass-resource"),
  ];
}

const key = (m: { dispatchType: string; dispatchData: unknown }) => `${m.dispatchType} ${JSON.stringify(m.dispatchData)}`;

const full = (player: PlayerId = 1) => board()
  .WithCardInHandForPlayer(player, MARINE)
  .WithCardInHandForPlayer(player, MARINE)
  .WithCardInHandForPlayer(player, Cards.units.sor.avenger)
  .WithCardInHandForPlayer(player, UPGRADE)
  .WithCardInHandForPlayer(player, EVENT)
  .WithCardInHandForPlayer(player, PILOT)
  .WithCardInHandForPlayer(player, EXPLOIT);

const poor = () => new GameStateBuilder()
  .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
  .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
  .FillResourcesForPlayer(1, MARINE, 2).WithActivePlayer(1);

const FIXTURES: [string, () => GameState][] = [
  ["a full hand and a board", () => full()
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, VEHICLE).WithGroundUnitForPlayer(2, MARINE).Build()],
  ["a full hand and nothing in play", () => full().Build()],
  ["little money, with units to Exploit", () => poor()
    .WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, EXPLOIT).WithCardInHandForPlayer(1, PILOT)
    .WithGroundUnitForPlayer(1, VEHICLE).WithGroundUnitForPlayer(1, MARINE).Build()],
  ["Smuggle resources", () => board().FillResourcesForPlayer(1, SMUGGLE, 3).Build()],
  ["Smuggle resources, too few", () => poor().FillResourcesForPlayer(1, SMUGGLE, 1).Build()],
  ["First Light with nothing to damage", () => board().FillResourcesForPlayer(1, Cards.units.shd.firstLight, 1).Build()],
  ["discard plays, granted and not", () => {
    const gs = board().WithCardInDiscardForPlayer(1, MARINE).WithCardInDiscardForPlayer(1, EVENT)
      .WithCardInDiscardForPlayer(2, MARINE).WithCardInDiscardForPlayer(2, UPGRADE).Build();
    gs.roundState.discardPlayGrants = [
      { player: 1, playId: gs.player1.discard[0].playId, free: false, source: "test" },
      { player: 1, playId: gs.player2.discard[0].playId, free: true, source: "test", fromOwnerDiscard: true },
      { player: 1, playId: gs.player2.discard[1].playId, free: true, source: "test", fromOwnerDiscard: true },
    ];
    return gs;
  }],
  ["Sentinels, Entrenched and exhausted units", () => board()
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE, false)
    .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.entrenched, 1)])
    .WithGroundUnitForPlayer(2, SENTINEL).Build()],
  ["a card Regional Governor names", () => {
    const gs = board().WithCardInHandForPlayer(1, MARINE).WithGroundUnitForPlayer(2, Cards.units.sor.regionalGovernor).Build();
    (gs.player2.groundArena[0] as { namedCardTitle?: string }).namedCardTitle = "Battlefield Marine";
    return gs;
  }],
  ["initiative already taken", () => board().WithInitiativePlayerBeing(2).WithInitiativeClaimed().Build()],
  ["the regroup resource step", () => full().WithGamePhase("RegroupResource").Build()],
  ["units with Actions, on both sides", () => board()
    .WithGroundUnitForPlayer(1, Cards.units.lof.caretakerMatron).WithGroundUnitForPlayer(1, Cards.units.shd.crosshair, false)
    .WithGroundUnitForPlayer(1, Cards.units.twi.satineKryze)
    .WithGroundUnitForPlayer(2, Cards.units.law.hunterForHire).WithGroundUnitForPlayer(2, Cards.units.lof.caretakerMatron)
    .WithCreditsForPlayer(1, 1).WithCardInDeckForPlayer(1, MARINE).Build()],
  ["a base upgrade Action and an Epic Action base", () => board()
    .MyBase(Cards.bases.sor.securityComplex)
    .WithUpgradesOnBaseForPlayer(1, [{ cardId: Cards.upgrades.hmw.bactaTank, playId: "900", owner: 1, controller: 1 }])
    .WithCardInDiscardForPlayer(1, MARINE).Build()],
  ["a splash base", () => board().MyBase(Cards.bases.law.daimyosPalace).WithCardInHandForPlayer(1, MARINE).Build()],
  ["a limited-use base", () => board().MyBase(Cards.bases.lof.mysticMonastery).Build()],
  ["a used leader and base", () => board()
    .MyLeader(Cards.leaders.sor.sabineWren, false, false, true).MyBase(Cards.bases.sor.securityComplex, 0, true).Build()],
  ["a deployed leader", () => board()
    .MyLeader(Cards.leaders.sor.sabineWren, true, true, true).WithGroundUnitForPlayer(1, Cards.leaders.sor.sabineWren).Build()],
  ["Player 2's turn", () => full(2).WithGroundUnitForPlayer(2, MARINE).WithActivePlayer(2).Build()],
];

describe("legal moves agree with the engine", () => {
  it.each(FIXTURES)("%s: lists exactly what is accepted", (_name, build) => {
    const context = contextFor(build());
    const gs = context.game.currentGameState;
    const player = gs.activePlayer;
    const accepted = candidates(gs, player).filter(d => !processDispatch(d, context).response.invalidAction);
    const listed = legalMoves(gs, player);
    expect(listed.map(key).sort()).toEqual([...new Set(accepted.map(key))].sort());
  });
});

// ---------------------------------------------------------------------------
// Random play
// ---------------------------------------------------------------------------

/** Deterministic Math.random, so a failing game can be replayed from its seed. */
function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POOL = [
  MARINE, VEHICLE, SENTINEL, PILOT, EXPLOIT, SMUGGLE, UPGRADE, EVENT,
  Cards.units.sor.yoda, Cards.units.sor.avenger, Cards.units.sor.wampa,
  Cards.units.sor.obiWanKenobi, Cards.upgrades.sor.snapshotReflexes, Cards.upgrades.sor.entrenched,
  Cards.units.sor.regionalGovernor, Cards.units.sor.consularSecurityForce,
  Cards.units.lof.caretakerMatron, Cards.units.shd.crosshair,
];

const LEADERS = [
  Cards.leaders.sor.sabineWren, Cards.leaders.sor.directorKrennic, Cards.leaders.sor.grandMoffTarkin,
  Cards.leaders.sor.lukeSkywalker, Cards.leaders.sor.bobaFett,
];
const BASES = [
  Cards.bases.sor.securityComplex, Cards.bases.law.daimyosPalace, Cards.bases.lof.mysticMonastery,
  Cards.bases.common.blue30HP,
];

function randomBoard(random: () => number): GameState {
  const card = () => POOL[Math.floor(random() * POOL.length)];
  const of = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  let b = board().MyLeader(of(LEADERS)).MyBase(of(BASES)).TheirLeader(of(LEADERS)).TheirBase(of(BASES))
    .FillResourcesForPlayer(1, SMUGGLE, 2);
  for (const player of [1, 2] as PlayerId[]) {
    for (let i = 0; i < 4; i++) b = b.WithCardInHandForPlayer(player, card());
    for (let i = 0; i < 6; i++) b = b.WithCardInDeckForPlayer(player, card());
    b = b.WithGroundUnitForPlayer(player, MARINE).WithGroundUnitForPlayer(player, VEHICLE);
  }
  return b.Build();
}

describe("random games", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(Array.from({ length: 30 }, (_, i) => i + 1))("seed %i: listed moves work and every prompt can be answered", seed => {
    const random = mulberry32(seed);
    vi.spyOn(Math, "random").mockImplementation(random);
    let context = contextFor(randomBoard(random));
    let request: ResolutionRequest | undefined;
    const history: string[] = [];
    const where = () => `seed ${seed}\n${history.slice(-12).join("\n")}`;

    for (let step = 0; step < 150; step++) {
      const gs = context.game.currentGameState;
      if (gs.defeatedPlayers.length > 0) return;
      let result: ReturnType<typeof processDispatch> | undefined;

      if (context.pending) {
        const options = answers(request!, gs).sort(() => random() - 0.5);
        for (const option of options) {
          const tried = processDispatch(option, context);
          if (!tried.response.invalidAction) { result = tried; history.push(key(option)); break; }
        }
        expect(result, `no legal answer to ${JSON.stringify(request)}\n${where()}`).toBeDefined();
      } else {
        const moves = legalMoves(gs, gs.activePlayer);
        if (moves.length === 0) return; // between phases, nothing for anyone to do
        const move = moves[Math.floor(random() * moves.length)];
        history.push(key(move));
        result = processDispatch(dispatch(move.player, move.dispatchType, move.dispatchData), context);
        expect(result.response.invalidReason, `listed move refused\n${where()}`).toBeUndefined();
      }
      context = result!.context;
      request = result!.response.resolutionNeeded;
    }
  });
});
