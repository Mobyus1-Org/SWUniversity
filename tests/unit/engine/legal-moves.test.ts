import { describe, expect, it } from "vitest";
import { legalMoves } from "@/server/engine/legal-moves";
import { SetGame } from "@/server/engine/core-functions";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import type { LegalMove } from "@/lib/engine/message-types";
import type { PendingResolution } from "@/server/engine/pending-resolution";
import { board } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

const MARINE = Cards.units.sor.battlefieldMarine;
const from = (moves: LegalMove[], zone: LegalMove["source"]["zone"]) => moves.filter(m => m.source.zone === zone);
const types = (moves: LegalMove[]) => moves.map(m => m.dispatchType);

describe("legalMoves: hand", () => {
  it("lists a playable card once, however many copies", () => {
    const gs = board().WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE).Build();
    expect(from(legalMoves(gs, 1), "hand")).toEqual([{
      player: 1, dispatchType: "play-card", dispatchData: { cardId: MARINE, fromZone: "Hand" },
      source: { zone: "hand", cardId: MARINE }, label: "Play Battlefield Marine",
    }]);
  });

  it("leaves out a card that can't be paid for, and an upgrade with nothing to go on", () => {
    const broke = new GameStateBuilder()
      .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
      .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
      .WithCardInHandForPlayer(1, MARINE).WithActivePlayer(1).Build();
    expect(from(legalMoves(broke, 1), "hand")).toEqual([]);
    const bare = board().WithCardInHandForPlayer(1, Cards.upgrades.sor.academyTraining).Build();
    expect(from(legalMoves(bare, 1), "hand")).toEqual([]);
  });
});

describe("legalMoves: attacks and turn", () => {
  it("offers an attack for a ready unit only", () => {
    const gs = board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE, false).Build();
    expect(from(legalMoves(gs, 1), "unit")).toEqual([{
      player: 1, dispatchType: "initiate-attack", dispatchData: { playId: gs.player1.groundArena[0].playId },
      source: { zone: "unit", playId: gs.player1.groundArena[0].playId, cardId: MARINE }, label: "Attack",
    }]);
  });

  it("offers no attack with nothing to attack", () => {
    const gs = board()
      .WithGroundUnitForPlayer(1, MARINE)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.entrenched, 1)])
      .Build();
    expect(from(legalMoves(gs, 1), "unit")).toEqual([]);
  });

  it("offers the initiative until it is taken, and always a pass", () => {
    expect(types(from(legalMoves(board().Build(), 1), "turn"))).toEqual(["claim-initiative", "pass-action"]);
    const gs = board().Build();
    gs.initiativeClaimed = true;
    gs.initiativePlayer = 2;
    expect(types(from(legalMoves(gs, 1), "turn"))).toEqual(["pass-action"]);
  });

  it("offers nothing off turn, after the game, or while a prompt is open", () => {
    const gs = board().WithGroundUnitForPlayer(1, MARINE).Build();
    expect(legalMoves(gs, 2)).toEqual([]);
    expect(legalMoves(gs, 1, { type: "leader-action", player: 1 } as PendingResolution)).toEqual([]);
    expect(legalMoves(board().WithDefeatedPlayer(2).Build(), 1)).toEqual([]);
  });

  it("offers resourcing each card, or not, in the regroup step", () => {
    const gs = board().WithCardInHandForPlayer(1, MARINE).WithGamePhase("RegroupResource").Build();
    expect(legalMoves(gs, 1).map(m => [m.dispatchType, m.dispatchData])).toEqual([
      ["regroup-resource", { handIndex: 0 }], ["pass-resource", {}],
    ]);
  });
});

describe("legalMoves: abilities", () => {
  const sides = () => new GameStateBuilder()
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, 14).WithActivePlayer(1);
  const one = (moves: LegalMove[], zone: LegalMove["source"]["zone"]) =>
    from(moves, zone).map(m => ({ data: m.dispatchData, label: m.label }));

  it("lists the leader's Action and its deploy", () => {
    const sabine = Cards.leaders.sor.sabineWren;
    const gs = sides().MyBase(Cards.bases.common.blue30HP).MyLeader(sabine).Build();
    expect(one(legalMoves(gs, 1), "leader")).toEqual([
      { data: { cardId: sabine }, label: "Sabine Wren: Action" },
      { data: { cardId: sabine, deployLeader: true, epicAction: true }, label: "Deploy Sabine Wren" },
    ]);
  });

  it("lists a unit's Action with its label, and the attack beside it", () => {
    const unit = Cards.units.lof.caretakerMatron;
    const gs = sides().MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
      .WithGroundUnitForPlayer(1, unit).Build();
    const playId = gs.player1.groundArena[0].playId;
    expect(from(legalMoves(gs, 1), "unit").map(m => [m.dispatchType, m.dispatchData, m.label])).toEqual([
      ["use-ability", { cardId: unit, playId }, "Draw a card"],
      ["initiate-attack", { playId }, "Attack"],
    ]);
  });

  it("still lists an exhausted unit's Action that needs no exhaust", () => {
    const unit = Cards.units.shd.crosshair;
    const gs = sides().MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
      .WithGroundUnitForPlayer(1, unit, false).WithGroundUnitForPlayer(2, MARINE).Build();
    expect(from(legalMoves(gs, 1), "unit").map(m => (m.dispatchData as { cardId: string }).cardId)).toEqual([`${unit}-1`]);
  });

  it("lists an opponent's unit whose Action you may use", () => {
    const hunter = Cards.units.law.hunterForHire;
    const gs = sides().MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
      .WithGroundUnitForPlayer(2, hunter).WithCreditsForPlayer(1, 1).Build();
    const playId = gs.player2.groundArena[0].playId;
    expect(one(legalMoves(gs, 1), "unit")).toEqual([{ data: { cardId: hunter, playId }, label: "Defeat a Credit: take control" }]);
  });

  it("lists a base's Epic Action until it is used", () => {
    const base = Cards.bases.sor.securityComplex;
    const gs = sides().MyBase(base).MyLeader(Cards.leaders.sor.directorKrennic).WithGroundUnitForPlayer(1, MARINE).Build();
    expect(one(legalMoves(gs, 1), "base")).toEqual([{ data: { cardId: base }, label: "Security Complex: Epic Action" }]);
    gs.player1.base.epicActionUsed = true;
    expect(one(legalMoves(gs, 1), "base")).toEqual([]);
  });

  it("lists an Action on a base upgrade", () => {
    const tank = Cards.upgrades.hmw.bactaTank;
    const gs = sides().MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
      .WithUpgradesOnBaseForPlayer(1, [{ cardId: tank, playId: "900", owner: 1, controller: 1 }])
      .WithCardInDiscardForPlayer(1, MARINE).Build();
    expect(one(legalMoves(gs, 1), "baseUpgrade")).toEqual([{ data: { cardId: tank, playId: "900" }, label: "Recur a non-Vehicle unit" }]);
  });
});

describe("legalMoves reads the state it is given", () => {
  it("even while another game is still set as current", () => {
    const stale = board().Build();
    SetGame({ id: "stale", currentGameState: stale, gameStateHistory: [], gameLog: [] });
    const unit = Cards.units.lof.caretakerMatron;
    const gs = board().WithGroundUnitForPlayer(1, unit).Build();
    try {
      expect(from(legalMoves(gs, 1), "unit").map(m => m.dispatchType)).toEqual(["use-ability", "initiate-attack"]);
    } finally {
      SetGame(null);
    }
  });
});
