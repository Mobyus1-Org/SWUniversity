import { randomUUID } from "crypto";
import { legalMoves } from "@/server/engine/legal-moves";
import type { GameState } from "@/lib/engine/game";
import type { GameDispatch, LegalMove, ResolutionRequest } from "@/lib/engine/message-types";
import type { PlayerId } from "@/lib/engine/core-models";

function makeDispatch(
  player: PlayerId,
  type: GameDispatch["dispatchType"],
  data: GameDispatch["dispatchData"],
): GameDispatch {
  return {
    dispatchId: randomUUID(),
    dispatchType: type,
    dispatchData: data,
    fromPlayer: player,
  };
}

/**
 * The order the depth-first search tries moves in. Deploys and attacks first: their lines are short,
 * and finding them before the large ability sub-trees keeps the search inside its time budget. Card
 * plays before leader and unit Actions for the same reason.
 */
function searchRank(move: LegalMove): number {
  switch (move.source.zone) {
    case "leader": return (move.dispatchData as { deployLeader?: boolean }).deployLeader ? 0 : 5;
    case "unit": return move.dispatchType === "initiate-attack" ? 1 : 6;
    case "hand": return 2;
    case "discard": return 3;
    case "resource": return 4;
    case "base":
    case "baseUpgrade": return 7;
    case "turn": return move.dispatchType === "claim-initiative" ? 8 : 9;
  }
}

/** Player 1's legal moves in search order; Player 2 only ever passes. */
export function getTopLevelActions(gs: GameState, moves: LegalMove[] = legalMoves(gs, 1)): GameDispatch[] {
  if (gs.activePlayer === 2) {
    return [makeDispatch(2, "pass-action", {})];
  }
  return [...moves]
    .sort((a, b) => searchRank(a) - searchRank(b))
    .map(m => makeDispatch(m.player, m.dispatchType, m.dispatchData));
}

export function getResolutionActions(resolution: ResolutionRequest, gs: GameState): GameDispatch[] {
  const dispatches: GameDispatch[] = [];

  switch (resolution.type) {
    case "Target": {
      // Zone-based base targets — opponent's base first so DFS finds the kill blow quickly
      if (resolution.fromZones?.includes("Base")) {
        for (const player of [...(resolution.baseTargetPlayers ?? [2, 1])].sort((a, b) => b - a)) {
          dispatches.push(
            makeDispatch(1, "choose-target", { targetZones: ["Base"], targetPlayers: [player] }),
          );
        }
      }
      // Each fromPlayId as a single-target dispatch
      for (const playId of resolution.fromPlayIds ?? []) {
        dispatches.push(makeDispatch(1, "choose-target", { targetPlayIds: [playId] }));
      }
      if (resolution.fromZones?.includes("Leader")) {
        dispatches.push(
          makeDispatch(1, "choose-target", { targetZones: ["Leader"], targetPlayers: [1] }),
        );
        dispatches.push(
          makeDispatch(1, "choose-target", { targetZones: ["Leader"], targetPlayers: [2] }),
        );
      }
      // Hand-index targets — fall back to full hand when fromIndices is absent
      const handIndices =
        resolution.fromIndices ??
        (resolution.fromZones?.includes("Hand") ? gs.player1.hand.map((_, i) => i) : []);
      if (resolution.needsMultiple && handIndices.length > 0) {
        // Multi-select hand (e.g. reveal-from-hand): try reveal-all and reveal-none
        dispatches.push(makeDispatch(1, "choose-target", { targetIndices: handIndices }));
        dispatches.push(makeDispatch(1, "choose-target", { targetIndices: [] }));
      } else {
        for (const idx of handIndices) {
          dispatches.push(
            makeDispatch(1, "choose-target", {
              targetZones: ["Hand"],
              targetPlayers: [1],
              targetIndices: [idx],
            }),
          );
        }
      }
      break;
    }
    case "Option": {
      for (const option of resolution.options) {
        dispatches.push(makeDispatch(1, "choose-option", { option }));
      }
      break;
    }
    case "Player": {
      for (const playerId of resolution.fromPlayers) {
        dispatches.push(makeDispatch(1, "choose-player", { playerId }));
      }
      break;
    }
    case "Trigger": {
      for (const cardId of resolution.fromCardIds) {
        dispatches.push(makeDispatch(1, "choose-trigger", { cardId }));
      }
      break;
    }
    case "Plot": {
      for (const playId of resolution.fromPlayIds) {
        dispatches.push(makeDispatch(1, "choose-target", { targetPlayIds: [playId] }));
      }
      // Declining Plot answers the prompt; a pass would be refused while it is open.
      dispatches.push(makeDispatch(1, "choose-target", { targetPlayIds: [] }));
      break;
    }
    case "SpreadDamage": {
      const { totalDamage, eligiblePlayIds, includesBase } = resolution;
      // Try putting all damage on each individual unit
      for (let i = 0; i < eligiblePlayIds.length; i++) {
        const assignments = eligiblePlayIds.map((id, j) => ({
          playId: id,
          damage: j === i ? totalDamage : 0,
        }));
        dispatches.push(makeDispatch(1, "choose-target", { spreadDamageAssignments: assignments }));
      }
      // If base is a valid target, try all damage on opponent's base
      if (includesBase) {
        const assigningPlayer = resolution.assigningPlayer ?? 1;
        const opponentBase = assigningPlayer === 1 ? "player2.base" : "player1.base";
        const baseAssignments = [
          ...eligiblePlayIds.map(id => ({ playId: id, damage: 0 })),
          { playId: opponentBase, damage: totalDamage },
        ];
        dispatches.push(makeDispatch(1, "choose-target", { spreadDamageAssignments: baseAssignments }));
      }
      // If optional, also try declining (0 damage to everyone)
      if (resolution.optional) {
        const zeroAssignments = eligiblePlayIds.map(id => ({ playId: id, damage: 0 }));
        dispatches.push(makeDispatch(1, "choose-target", { spreadDamageAssignments: zeroAssignments }));
      }
      break;
    }
    case "PeekHand": {
      if (resolution.mustDiscard) {
        for (const idx of resolution.eligibleIndices) {
          dispatches.push(makeDispatch(1, "choose-target", { targetIndices: [idx] }));
        }
      } else {
        // Player may decline to discard
        dispatches.push(makeDispatch(1, "choose-target", { targetIndices: [] }));
        for (const idx of resolution.eligibleIndices) {
          dispatches.push(makeDispatch(1, "choose-target", { targetIndices: [idx] }));
        }
      }
      break;
    }
    case "DeckSearch": {
      // Take nothing
      dispatches.push(makeDispatch(1, "choose-target", { targetPlayIds: [] }));
      // Take each card individually
      for (const choice of resolution.choices) {
        dispatches.push(makeDispatch(1, "choose-target", { targetPlayIds: [choice.tempId] }));
      }
      break;
    }
  }

  return dispatches;
}
