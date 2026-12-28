import { randomUUID } from "crypto";
import { getResolutionActions } from "@/server/puzzle/solver/actions";
import type { DispatchData, DispatchType, GameDispatch, ResolutionRequest } from "@/lib/engine/message-types";
import type { PlayerId } from "@/lib/engine/core-models";
import type { GameState } from "@/lib/engine/game";

export const dispatch = (fromPlayer: PlayerId, dispatchType: DispatchType, dispatchData: DispatchData): GameDispatch =>
  ({ dispatchId: randomUUID(), fromPlayer, dispatchType, dispatchData });

/** Answers to try for a prompt: the solver's, plus multi-picks and empty selections. */
export function answers(request: ResolutionRequest, gs: GameState): GameDispatch[] {
  const player = request.player ?? 1;
  const send = (dispatchType: DispatchType, dispatchData: DispatchData) => dispatch(player, dispatchType, dispatchData);
  const out = getResolutionActions(request, gs).map(a => ({ ...a, fromPlayer: player }));
  const picks = (ids: string[]) => { for (let n = 0; n <= ids.length; n++) out.push(send("choose-target", { targetPlayIds: ids.slice(0, n) })); };
  if (request.type === "Target") {
    picks(request.fromPlayIds ?? []);
    picks(request.fromChoices?.slice(0, 1) ?? []);
    if (request.fromZones?.includes("Hand")) {
      const hand = (request.handOwner === 2 ? gs.player2 : gs.player1).hand;
      const indices = request.fromIndices ?? hand.map((_, i) => i);
      for (let n = 0; n <= indices.length; n++) out.push(send("choose-target", { targetZones: ["Hand"], targetPlayers: [request.handOwner ?? player], targetIndices: indices.slice(0, n) }));
    }
    for (const p of request.baseTargetPlayers ?? [1, 2]) out.push(send("choose-target", { targetZones: ["Base"], targetPlayers: [p as PlayerId] }));
  }
  if (request.type === "DeckSearch" || request.type === "RevealDiscard") picks(request.choices.map(c => c.tempId));
  if (request.type === "SpreadDamage") {
    out.push(send("choose-target", { spreadDamageAssignments: [] }));
    for (const id of request.eligiblePlayIds)
      for (let damage = 1; damage <= request.totalDamage; damage++) out.push(send("choose-target", { spreadDamageAssignments: [{ playId: id, damage }] }));
  }
  if (request.type === "ViewCards") out.push(send("choose-option", { option: "OK" }));
  if (request.type === "DontGetCocky") out.push(send("choose-option", { option: "Stop" }), send("choose-option", { option: "Reveal" }));
  return out;
}
