import type { GameState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import type { DispatchData, DispatchType, LegalMove } from "@/lib/engine/message-types";
import type { PendingResolution } from "@/server/engine/pending-resolution";
import { CardTitle } from "@/server/engine/card-db/generated";
import { DiscardPlayableCards, effectiveSmuggleCost, playHandBlocker, smuggleBlocker } from "@/server/engine/card-playability";
import { WithAmbientGame } from "@/server/engine/core-functions";
import {
  attackBlocker, baseActionBlocker, baseUpgradeActionBlocker, claimInitiativeBlocker, isLimitedActionBase,
  leaderActionBlocker, leaderDeployBlocker, mayUseUnit, turnBlocker, unitAbilityId, unitActionBlocker,
} from "@/server/engine/move-checks";
import { ActionAbilities } from "@/server/engine/actions/action-ability";
import { unitActionLabel } from "@/server/engine/move-labels";

const title = (cardId: string) => CardTitle(cardId) || cardId;

/**
 * Everything `player` may do right now. Empty while a prompt is open: the answers to it are what
 * the prompt offers (its ResolutionRequest).
 */
export function legalMoves(game: GameState, player: PlayerId, pending: PendingResolution | null = null): LegalMove[] {
  if (pending || game.defeatedPlayers.length > 0 || player !== game.activePlayer) return [];
  return WithAmbientGame(game, () => listMoves(game, player));
}

function listMoves(game: GameState, player: PlayerId): LegalMove[] {
  const me = player === 1 ? game.player1 : game.player2;
  const move = (
    dispatchType: DispatchType, dispatchData: DispatchData, source: LegalMove["source"], label: string, cost?: number,
  ): LegalMove => ({ player, dispatchType, dispatchData, source, label, ...(cost !== undefined && { cost }) });

  if (game.gamePhase === "RegroupResource") {
    return [
      ...me.hand.map((c, handIndex) => move("regroup-resource", { handIndex }, { zone: "hand", cardId: c.cardId }, `Resource ${title(c.cardId)}`)),
      move("pass-resource", {}, { zone: "turn" }, "Don't resource"),
    ];
  }
  if (turnBlocker(game, player)) return [];

  const moves: LegalMove[] = [];
  for (const cardId of new Set(me.hand.map(c => c.cardId))) {
    if (playHandBlocker(game, player, cardId) === null)
      moves.push(move("play-card", { cardId, fromZone: "Hand" }, { zone: "hand", cardId }, `Play ${title(cardId)}`));
  }
  for (const { playId, cardId, cost } of DiscardPlayableCards(game, player)) {
    moves.push(move("play-card", { cardId, fromZone: "Discard", playId }, { zone: "discard", playId, cardId }, `Play ${title(cardId)}`, cost));
  }
  for (const resource of me.resources) {
    if (smuggleBlocker(game, player, resource.playId) === null)
      moves.push(move("play-smuggle", { playId: resource.playId }, { zone: "resource", playId: resource.playId, cardId: resource.cardId },
        `Smuggle ${title(resource.cardId)}`, effectiveSmuggleCost(game, player, resource) ?? undefined));
  }
  const leader = me.leader.cardId;
  if (leaderActionBlocker(game, player) === null)
    moves.push(move("use-ability", { cardId: leader }, { zone: "leader", cardId: leader }, `${title(leader)}: Action`));
  if (leaderDeployBlocker(game, player) === null)
    moves.push(move("use-ability", { cardId: leader, deployLeader: true, epicAction: true }, { zone: "leader", cardId: leader }, `Deploy ${title(leader)}`));

  // Both players' units: a few Actions may be used on a unit you don't control.
  for (const unit of [game.player1, game.player2].flatMap(p => [...p.groundArena, ...p.spaceArena])) {
    const source = { zone: "unit" as const, playId: unit.playId, cardId: unit.cardId };
    for (const id of new Set(mayUseUnit(unit, player) ? ActionAbilities(unit.cardId, player, unit.playId) : [])) {
      if (unitAbilityId(unit, id) === id && unitActionBlocker(game, player, unit.playId, id) === null)
        moves.push(move("use-ability", { cardId: id, playId: unit.playId }, source, unitActionLabel(id)));
    }
    if (unit.controller === player && attackBlocker(game, player, unit.playId) === null)
      moves.push(move("initiate-attack", { playId: unit.playId }, source, "Attack"));
  }

  const base = me.base.cardId;
  if (baseActionBlocker(game, player) === null)
    moves.push(move("use-ability", { cardId: base }, { zone: "base", cardId: base },
      `${title(base)}: ${isLimitedActionBase(base) ? "Action" : "Epic Action"}`));
  for (const upgrade of [...(game.player1.base.upgrades ?? []), ...(game.player2.base.upgrades ?? [])]) {
    if (baseUpgradeActionBlocker(game, player, upgrade.playId) === null)
      moves.push(move("use-ability", { cardId: upgrade.cardId, playId: upgrade.playId },
        { zone: "baseUpgrade", playId: upgrade.playId, cardId: upgrade.cardId }, unitActionLabel(upgrade.cardId)));
  }
  if (claimInitiativeBlocker(game) === null) moves.push(move("claim-initiative", {}, { zone: "turn" }, "Take the initiative"));
  moves.push(move("pass-action", {}, { zone: "turn" }, "Pass"));
  return moves;
}
