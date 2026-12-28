import { PlayerId, CardInPlay } from "@/lib/engine/core-models";
import type { GameState } from "@/lib/engine/game";
import { CardTitle, CardType } from "@/server/engine/card-db/generated";
import { Unit } from "@/server/engine/unit";

/**
 * Cards chosen by NAME. A named title is stored on the unit that named it (`namedCardTitle`), so it
 * ends when that unit leaves play; a phase-long one is a current effect.
 *
 * Everything here takes the state rather than reading an ambient game, because the client prices and
 * renders cards with no game loaded.
 */

/** Upgrades whose abilities live on the BASE ("Attached base gains: …"), so a named base loses them too. */
const GRANTS_TO_BASE = new Set(["HMW_070", "HMW_112", "HMW_113", "HMW_126", "HMW_147", "HMW_160", "HMW_172", "HMW_205", "HMW_206", "HMW_271"]);

const unitsOf = (gs: GameState, player: PlayerId) => {
  const p = player === 1 ? gs.player1 : gs.player2;
  return [...(p?.groundArena ?? []), ...(p?.spaceArena ?? [])];
};

/**
 * SEC_046 Galen Erso — "each non-leader card an opponent owns with that name, including those not in
 * play, loses all abilities (and can't gain abilities)". `title` is what was named.
 */
export function TitleBlanked(gs: GameState | null | undefined, title: string | undefined, owner: PlayerId): boolean {
  if (!gs || !title) return false;
  const opponent: PlayerId = owner === 1 ? 2 : 1;
  return unitsOf(gs, opponent).some(u => u.cardId === "SEC_046" && u.namedCardTitle === title
    && !Unit.FromInterface(u).LostAbilitiesByEffects());
}

export function NameBlanked(gs: GameState | null | undefined, cardId: string, owner: PlayerId): boolean {
  if (!gs || CardType(cardId) === "Leader") return false;
  return TitleBlanked(gs, CardTitle(cardId), owner);
}

/** Whether the upgrade on `host` has lost its abilities by name. A token belongs to its host's owner. */
export function UpgradeBlanked(gs: GameState | null | undefined, upgrade: { cardId: string; owner?: PlayerId; controller?: PlayerId }, host?: { owner?: PlayerId; controller: PlayerId }): boolean {
  const owner = upgrade.cardId.includes("_T") ? (host?.owner ?? host?.controller) : (upgrade.owner ?? upgrade.controller);
  return !!owner && NameBlanked(gs, upgrade.cardId, owner);
}

/** The Fortify upgrades on `player`'s base that still have their abilities. */
export function LiveBaseUpgrades(gs: GameState, player: PlayerId): CardInPlay[] {
  const base = (player === 1 ? gs.player1 : gs.player2).base;
  const baseBlanked = NameBlanked(gs, base.cardId, player);
  return (base.upgrades ?? []).filter(u => !NameBlanked(gs, u.cardId, player) && !(baseBlanked && GRANTS_TO_BASE.has(u.cardId)));
}

/**
 * "Opponents can't play cards with that name" (SOR_062 Regional Governor, ASH_077 Ryder Azadi) and
 * "cards with that name can't be played this phase" (LAW_243 Transmission Jamming, both players).
 */
export function PlayBlockedByName(gs: GameState, player: PlayerId, cardId: string): boolean {
  const title = CardTitle(cardId);
  if (!title) return false;
  if (gs.currentEffects.some(e => e.cardId === `${NAMED_THIS_PHASE}|${title}`)) return true;
  return unitsOf(gs, player === 1 ? 2 : 1).some(u => (u.cardId === "SOR_062" || u.cardId === "ASH_077")
    && u.namedCardTitle === title && !Unit.FromInterface(u).LostAbilities());
}

export const NAMED_THIS_PHASE = "LAW_243_named";

/** SHD_202 Qi'ra — "each card with that name costs 3 resources more for your opponents to play." */
export function NamedCostTax(gs: GameState, player: PlayerId, cardId: string): number {
  const title = CardTitle(cardId);
  return unitsOf(gs, player === 1 ? 2 : 1).filter(u => u.cardId === "SHD_202" && u.namedCardTitle === title
    && !Unit.FromInterface(u).LostAbilities()).length * 3;
}
