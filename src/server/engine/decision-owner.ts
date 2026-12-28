import type { GameState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import type { IndirectDamagePending, PendingResolution } from "@/server/engine/pending-resolution";
import {
  FindUpgradeByPlayId,
  GetAllUnits,
  GetUnitByPlayId,
  PlayerAssignsOwnIndirectDamage,
  UnitAssignsOwnIndirectDamage,
  WithAmbientGame,
} from "@/server/engine/core-functions";

/**
 * Who divides indirect damage: the victim, unless the dealer overrides that, either player-wide
 * (JTL_143 Devastator) or for one unit (JTL_171 Targeting Computer). Neither applies to damage a
 * player aims at themselves; there is nothing to take over.
 */
export function indirectAssigner(pending: IndirectDamagePending): PlayerId {
  return pending.targetPlayer !== pending.sourcePlayer
    && (PlayerAssignsOwnIndirectDamage(pending.sourcePlayer)
        || UnitAssignsOwnIndirectDamage(pending.sourcePlayId, pending.sourcePlayer))
    ? pending.sourcePlayer
    : pending.targetPlayer;
}

/** The player who must answer this prompt. Nobody else's answer is accepted. */
export function decisionOwner(pending: PendingResolution, game: GameState): PlayerId {
  return WithAmbientGame(game, () => ownerOf(pending, game));
}

function ownerOf(pending: PendingResolution, game: GameState): PlayerId {
  const acting = game.roundState.actingPlayer ?? game.activePlayer;
  switch (pending.type) {
    case "attack-target":
    case "resolve-attack":
      return GetUnitByPlayId(game, pending.attackerPlayId)?.controller ?? acting;
    case "defeat-copy": {
      const playId = pending.eligiblePlayIds[0];
      return GetAllUnits(game).find(u => u.playId === playId)?.controller
        ?? FindUpgradeByPlayId(playId)?.controller
        ?? acting;
    }
    case "trigger-order":          return pending.triggers[0]?.fromPlayer ?? acting;
    case "trigger-player-order":   return pending.activePlayer;
    case "choose-indirect-target": return pending.sourcePlayer;
    case "indirect-damage":        return indirectAssigner(pending);
    case "trench-reveal":          return pending.chooser;
    case "discard-from-hand":      return pending.targetPlayer;
    case "bounty":                 return pending.collectingPlayer;
    case "peek-hand":              return pending.peekingPlayer;
    case "piloting-option":
    case "exploit-option":
    case "exploit-target":
    case "credit-payment-option":
    case "credit-payment-amount":
    case "bamboozle-alt-cost":
    case "bamboozle-alt-cost-discard": return pending.playingPlayer;
    case "when-defeated-choice":   return pending.controlledBy;
    case "ability-option":
    case "ability-target":         return pending.player;
    case "leader-action":
    case "choose-one":
    case "thrawn-replay":
    case "hand-to-deck":
    case "on-attack-order":
    case "upgrade-target":
    case "plot-order":
    case "plot-window":
    case "when-deployed":
    case "spread-damage":
    case "spread-tokens":
    case "spread-heal":
    case "return-from-discard":
    case "budget-select":
    case "give-xp-multiple":
    case "play-from-hand":
    case "deck-search":
    case "view-cards":
    case "mill":
    case "mill-result":
    case "reveal-from-hand":
    case "reveal-discard":
    case "dont-get-cocky":
    case "choose-aspect-effect":   return pending.player;
    default: {
      const unhandled: never = pending;
      throw new Error(`No owner for pending ${(unhandled as PendingResolution).type}`);
    }
  }
}
