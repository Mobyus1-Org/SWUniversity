import { describe, expect, it } from "vitest";
import { randomUUID } from "crypto";
import { processPuzzleDispatch, resolveAutoOption } from "@/server/puzzle/puzzle-dispatch";
import { SetGame } from "@/server/engine/core-functions";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import type { PendingResolution } from "@/server/engine/pending-resolution";
import { board } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

// Prompts Player 2 owns that no card-specific entry answers: the puzzle CPU must still answer them,
// or the solver would be asked to make the opponent's choice.

const MARINE = Cards.units.sor.battlefieldMarine;
const SENTINEL = Cards.units.sor.cloudCityWingGuard;

function built(b: GameStateBuilder = board()) {
  const gs = b.Build();
  SetGame({ id: "t", currentGameState: gs, gameStateHistory: [], gameLog: [] });
  return gs;
}

const answer = (pending: unknown, b?: GameStateBuilder) => {
  const gs = built(b);
  return resolveAutoOption(pending as PendingResolution, gs);
};
const option = (o: string) => ({ dispatchType: "choose-option", dispatchData: { option: o } });
const targets = (...targetPlayIds: string[]) => ({ dispatchType: "choose-target", dispatchData: { targetPlayIds } });
const trigger = (label: string) => ({ label, triggerType: "when-defeated", cardId: MARINE, fromPlayer: 2 });

describe("puzzle CPU answers what it owns", () => {
  it("resolves its own triggers in the listed order", () => {
    expect(answer({ type: "trigger-order", triggers: [trigger("First"), trigger("Second")] })).toEqual(option("First"));
    expect(answer({ type: "on-attack-order", player: 2, attackerPlayId: "x", triggers: [{ cardId: MARINE, label: "A" }, { cardId: MARINE, label: "B" }] })).toEqual(option("A"));
    expect(answer({ type: "trigger-player-order", activePlayer: 2 })).toEqual(option("Mine"));
  });

  it("takes an Ambush attack it is offered", () => {
    expect(answer({
      type: "ability-option", cardId: MARINE, player: 2, helperText: "", continuation: null,
      onYes: { type: "attack-target", attackerPlayId: "x", source: "ambush" },
    })).toEqual(option("Yes"));
  });

  it("keeps the newest copy of a duplicated unique", () => {
    const unique = Cards.units.jtl.l337;
    const gs = built(board().WithGroundUnitForPlayer(2, unique).WithGroundUnitForPlayer(2, unique));
    const [older, newer] = gs.player2.groundArena.map(u => u.playId);
    expect(resolveAutoOption({ type: "defeat-copy", eligiblePlayIds: [older, newer], enteringPlayId: newer }, gs))
      .toEqual(targets(older));
  });

  it("attacks the solver's base when it may, else the first unit offered", () => {
    const open = board().WithGroundUnitForPlayer(2, MARINE);
    const gsOpen = built(open);
    expect(resolveAutoOption({ type: "attack-target", attackerPlayId: gsOpen.player2.groundArena[0].playId, source: "x" }, gsOpen))
      .toEqual({ dispatchType: "choose-target", dispatchData: { targetZones: ["Base"], targetPlayers: [1] } });

    const walled = board().WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(1, SENTINEL);
    const gsWalled = built(walled);
    expect(resolveAutoOption({ type: "attack-target", attackerPlayId: gsWalled.player2.groundArena[0].playId, source: "x" }, gsWalled))
      .toEqual(targets(gsWalled.player1.groundArena[0].playId));
  });

  it("takes the best cards in Admiral Trench's reveal", () => {
    const revealed = [
      { tempId: "0", cardId: MARINE }, { tempId: "1", cardId: Cards.units.sor.avenger }, { tempId: "2", cardId: SENTINEL },
    ];
    const pending = { type: "trench-reveal", cardId: Cards.leaders.jtl.admiralTrench, player: 1, chooser: 2, revealed };
    expect(answer({ ...pending, stage: "opponent-discard" })).toEqual(targets("1", "2"));
    expect(answer({ ...pending, player: 2, stage: "self-draw" })).toEqual(targets("1"));
  });

  it("keeps its Credits and defeats only those it must", () => {
    expect(answer({ type: "credit-payment-option", playingPlayer: 2, minForced: 0, maxUseful: 1 })).toEqual(option("No"));
    expect(answer({ type: "credit-payment-amount", playingPlayer: 2, minForced: 1, maxUseful: 3 })).toEqual(option("1"));
  });

  it("buffs its strongest unit with Boba Fett", () => {
    const b = board().WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, Cards.units.sor.wampa);
    const gs = built(b);
    const ids = gs.player2.groundArena.map(u => u.playId);
    const base = { cardId: Cards.leaders.shd.bobaFett, player: 2, helperText: "", continuation: null };
    expect(resolveAutoOption({ ...base, type: "ability-option" } as PendingResolution, gs)).toEqual(option("Yes"));
    expect(resolveAutoOption({ ...base, type: "ability-target", fromPlayIds: ids } as PendingResolution, gs)).toEqual(targets(ids[1]));
  });

  it("moves the opponent's defeated L3-37 onto a Vehicle without asking the solver", () => {
    const gs = built(board()
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
      .WithGroundUnitForPlayer(2, Cards.units.jtl.l337)
      .WithGroundUnitForPlayer(2, Cards.units.ash.atStRaider));
    const send = (context: Parameters<typeof processPuzzleDispatch>[1], type: "play-card" | "choose-target", data: object) =>
      processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: type, dispatchData: data as never, fromPlayer: 1 }, context);
    const l337 = gs.player2.groundArena[0].playId;
    const first = send({ game: { id: "t", currentGameState: gs, gameStateHistory: [], gameLog: [] }, pending: null },
      "play-card", { cardId: Cards.events.sor.vanquish, fromZone: "Hand" });
    const out = send(first.context, "choose-target", { targetPlayIds: [l337] });
    const p2 = out.context.game.currentGameState.player2;
    expect(out.context.pending).toBeNull();
    expect(p2.groundArena.map(u => u.cardId)).toEqual([Cards.units.ash.atStRaider]);
    expect(p2.groundArena[0].upgrades.map(u => u.cardId)).toEqual([Cards.units.jtl.l337]);
  });
});
