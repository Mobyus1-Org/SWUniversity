import type { GameState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import type {
  ChooseOptionDispatchData, ChooseTargetDispatchData, GameDispatch, NeedsTarget, ResolutionRequest,
} from "@/lib/engine/message-types";

// Whether an answer fits what the prompt offered. Handlers keep their own rules (combined cost,
// budgets, exact totals, whether declining is allowed); this is the guarantee that nothing outside
// the offer ever reaches them.

const NOT_OFFERED = "That isn't one of the choices.";
const TOO_MANY = "Too many targets.";
const DUPLICATE = "Duplicate target.";
const BAD_OPTION = "That isn't one of the options.";

const repeats = (values: readonly unknown[]) => new Set(values).size !== values.length;
const baseOwner = (playId: string): PlayerId | null => {
  const m = /^player([12])\.base$/.exec(playId);
  return m ? (Number(m[1]) as PlayerId) : null;
};

/** A selection from a fixed list: no repeats, nothing unlisted, no more than `max`. */
function picks(chosen: readonly (string | number)[], offered: readonly (string | number)[], max = Infinity): string | null {
  if (repeats(chosen)) return DUPLICATE;
  if (chosen.some(c => !offered.includes(c))) return NOT_OFFERED;
  return chosen.length > max ? TOO_MANY : null;
}

function validateTarget(request: NeedsTarget, data: ChooseTargetDispatchData, game: GameState): string | null {
  const ids = data.targetPlayIds ?? [];
  const indices = data.targetIndices ?? [];
  const zones = data.targetZones ?? [];
  const offered = [...(request.fromPlayIds ?? []), ...(request.fromChoices ?? [])];
  if ((repeats(ids) && !request.allowRepeats) || repeats(indices)) return DUPLICATE;

  // A base may be offered as a zone or as a "playerN.base" id; either way of answering counts.
  const bases: PlayerId[] = request.fromZones?.includes("Base")
    ? request.baseTargetPlayers ?? [1, 2]
    : offered.map(baseOwner).filter((p): p is PlayerId => p !== null);

  for (const id of ids) {
    const owner = baseOwner(id);
    if (!offered.includes(id) && !(owner && bases.includes(owner))) return NOT_OFFERED;
  }
  if (zones.includes("Base") && (bases.length === 0 || (data.targetPlayers ?? []).some(p => !bases.includes(p))))
    return NOT_OFFERED;
  if (zones.includes("Leader") && !request.fromZones?.includes("Leader")) {
    // A leader may be offered as a "playerN.leader" id instead (SEC_188).
    const leaders = data.targetPlayers ?? [1, 2];
    if (!leaders.some(p => offered.includes(`player${p}.leader`))) return NOT_OFFERED;
  }

  if (indices.length > 0) {
    if (!request.fromZones?.includes("Hand")) return NOT_OFFERED;
    const size = (request.handOwner === 2 ? game.player2 : game.player1).hand.length;
    if (indices.some(i => !Number.isInteger(i) || i < 0 || i >= size || (request.fromIndices && !request.fromIndices.includes(i))))
      return NOT_OFFERED;
  }

  const count = ids.length + indices.length || (zones.includes("Base") || zones.includes("Leader") ? 1 : 0);
  const max = request.maxTargets ?? (request.needsMultiple ? Infinity : 1);
  return count > max ? TOO_MANY : null;
}

export function validateAnswer(request: ResolutionRequest, dispatch: GameDispatch, game: GameState): string | null {
  const data = dispatch.dispatchData as ChooseTargetDispatchData & Partial<ChooseOptionDispatchData>;
  const isTarget = dispatch.dispatchType === "choose-target";

  switch (request.type) {
    case "Target":
      return isTarget ? validateTarget(request, data, game) : NOT_OFFERED;
    case "Option":
      return dispatch.dispatchType === "choose-option" && request.options.includes(data.option!) ? null : BAD_OPTION;
    case "SpreadDamage": {
      if (!isTarget) return NOT_OFFERED;
      const assigned = data.spreadDamageAssignments ?? [];
      if (assigned.some(a => !Number.isInteger(a.damage) || a.damage < 0)) return NOT_OFFERED;
      const used = assigned.filter(a => a.damage > 0);
      if (used.some(a => !request.eligiblePlayIds.includes(a.playId))) return NOT_OFFERED;
      return used.reduce((sum, a) => sum + a.damage, 0) > request.totalDamage ? "Too much damage assigned." : null;
    }
    case "DeckSearch":
      return isTarget ? picks(data.targetPlayIds ?? [], request.choices.map(c => c.tempId), request.maxChoices) : NOT_OFFERED;
    case "RevealDiscard":
      return isTarget ? picks(data.targetPlayIds ?? [], request.choices.map(c => c.tempId)) : NOT_OFFERED;
    case "Plot":
      return isTarget ? picks(data.targetPlayIds ?? [], request.fromPlayIds, 1) : NOT_OFFERED;
    case "PeekHand":
      // A look with nothing to discard is dismissed with whatever the client sends.
      if (!request.mustDiscard) return null;
      return isTarget ? picks(data.targetIndices ?? [], request.eligibleIndices, 1) : NOT_OFFERED;
    default:
      return null; // ViewCards and DontGetCocky are acknowledgements; Player/Trigger are unused.
  }
}
