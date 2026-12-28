import { PlayerId } from "@/lib/engine/core-models";
import type { GameState } from "@/lib/engine/game";
import { CardTitle } from "@/server/engine/card-db/generated";
import { BaseHasTrait, DrawCardForPlayer, GetGame, GetPlayer, GetUnitsForPlayer, mandatoryTarget, TOKEN_CREATED_THIS_PHASE, UsableCreditTokens } from "@/server/engine/core-functions";
import { PendingResolution } from "@/server/engine/pending-resolution";

/** HMW_188 Giant Gorax — "If you control an Endor base, each opponent chooses one." */
export function goraxChoice(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  if (!BaseHasTrait(player, "Endor")) return continuation;
  return { type: "choose-one", cardId: "HMW_188", player: player === 1 ? 2 : 1, data: { caster: player }, continuation,
    options: [{ id: "damage", label: "They deal 3 damage to your unit or base" }, { id: "discard", label: "You discard a card and defeat a resource" }] };
}

/** LAW_016 The Client, both sides — "If you created a token this phase, exhaust an enemy unit." */
export function theClientExhaust(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const gs = GetGame()?.currentGameState;
  if (!gs?.currentEffects.some(e => e.cardId === TOKEN_CREATED_THIS_PHASE && e.affectedPlayer === player)) return continuation;
  const foes = GetUnitsForPlayer(player === 1 ? 2 : 1).filter(u => u.ready);
  return foes.length === 0 ? continuation : mandatoryTarget("LAW_016", player, foes.map(u => u.playId), continuation);
}

/** SEC_218 Cikatro Vizago — reveal the top card; the opponent may pay 1, otherwise you draw it. */
export function vizagoReveal(game: GameState, log: string[], player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const top = GetPlayer(game, player).deck.at(-1);
  if (!top) return continuation;
  log.push(`${CardTitle("SEC_218")}: revealed ${CardTitle(top.cardId)}.`);
  const foe = player === 1 ? 2 : 1;
  const canPay = GetPlayer(game, foe).resources.some(r => r.ready) || UsableCreditTokens(game, foe) > 0;
  if (!canPay) {
    DrawCardForPlayer(game, log, player);
    return continuation;
  }
  return { type: "ability-option", cardId: "SEC_218", player: foe, helperText: `Pay 1 resource so your opponent doesn't draw ${CardTitle(top.cardId)}?`,
    yesLabel: "Pay 1", noLabel: "Let them draw", onYes: null, continuation };
}
