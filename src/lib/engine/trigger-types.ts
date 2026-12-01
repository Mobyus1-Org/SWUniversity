import { Base, PlayerId, Unit } from "@/lib/engine/core-models";

export type TriggerType =
  | "when-played"
  | "when-deployed"
  | "when-defeated"
  | "on-attack"
  | "on-defense"
  | "when-attack-ends"
  | "when-unit-deals-damage"
  | "when-unit-takes-damage"
  | "when-base-damaged"
  | "when-card-drawn"  // reaction to drawing a specific card (e.g. LOF_148 Rey)
  | "opponent-drew"    // reaction to an opponent drawing 1+ cards in one event (e.g. HMW_169 Crosshair)
  | "when-discarded"   // reaction to a specific card being discarded from hand or deck (e.g. LAW_206)
  | "when-upgrade-detached"
  | "shielded"  // same timing window as when-played
  | "ambush"    // same timing window as when-played
  | "support"   // same timing window as when-played (and as when-deployed, for leaders)
  | "leader-reaction"
  | "card-played-reaction"  // reaction triggered by playing a card
  | "enemy-unit-defeated"
  | "use-the-force"  // reaction to its controller using the Force (e.g. LOF_260 The Father)
  | "unit-entered-play"  // reaction to any unit entering play, tokens included (e.g. HMW_171 Trap Field)
  | "damage-prevention"  // a replacement effect asking whether to prevent a damage instance (ASH_062)
  | "base-upgrade-defeat"  // a base upgrade's defeat held back from a synchronous site so HMW_060 Rampart can be offered
  | "dealt-heavy-damage"  // reaction to dealing one instance of N+ damage (e.g. HMW_011 Darth Sidious)
  | "when-unit-healed"  // reaction to 1+ damage being healed from a unit (e.g. JTL_062 Silver Angel)
  | "when-base-healed"  // reaction to 1+ damage being healed from your base (e.g. IC27_026 Darth Sidious)
  | "hand-revealed-or-discarded"  // reaction to revealing or discarding 1+ cards from your hand (SEC_016 Padmé Amidala)
  | "regroup-start"  // "When the regroup phase starts" (e.g. HMW_004 deployed as The Death Star)
  | "non-combat-damage"  // reaction to non-combat damage landing on your unit or base (HMW_013 Cham Syndulla)
  | "you-drew"  // reaction to YOU drawing 1+ cards during the action phase (LAW_052 The Mandalorian)
  | "attach-reaction"  // "When you play an upgrade on this unit" / "When a Pilot attaches to this unit" (JTL_202, JTL_223)

export interface TriggerEntry {
  triggerType: TriggerType;
  cardId: string;
  fromPlayer: PlayerId;
  playId?: string;  // the unit this trigger is about (e.g. for shielded)
  context?: TriggerContext;
  nested?: boolean; // true when this trigger arose during resolution of another trigger (CR 7.6.11)
  /**
   * A When Defeated that waits in the bag to be ORDERED against the other triggers that went off
   * at the same time (e.g. at the start of the regroup phase, beside HMW_004 The Death Star),
   * rather than resolving first in the bag's in-order When Defeated pass.
   */
  orderable?: boolean;
}

/** How much was healed from the base — IC27_026 Darth Sidious deals "that much" damage. */
export interface BaseHealedContext {
  amount: number;
}

/** What the non-combat damage landed on — one of the two is set (HMW_013 Cham Syndulla). */
export interface NonCombatDamageContext {
  damagedPlayId?: string;
  damagedBasePlayer?: PlayerId;
}

/** How much damage a unit was dealt and survived — SEC_002 Jabba the Hutt deals "that much". */
export interface SurvivedDamageContext {
  amount: number;
}

export type TriggerContext =
  | BaseHealedContext
  | SurvivedDamageContext
  | NonCombatDamageContext
  | WhenDefeatedContext
  | WhenUnitDealsDamageContext
  | WhenUnitTakesDamageContext
  | WhenBaseDamagedContext
  | WhenUpgradeDetachedContext
  | CardPlayedContext
  | DealtHeavyDamageContext
  | DamagePreventionContext;

/**
 * A damage instance held back so its target's controller can be asked whether to replace it
 * (ASH_062). Everything DealDamageToUnit needs to re-issue the instance verbatim travels here —
 * the damage has NOT been applied when this trigger is queued.
 */
export interface DamagePreventionContext {
  sourceCardId: string;
  targetPlayId: string;
  amount: number;
  sourcePlayer?: PlayerId;
}

export interface WhenDefeatedContext {
  defeatedUnit: Unit;
}

export interface WhenUnitDealsDamageContext {
  sourceUnit: Unit;
  target: Unit | Base;
  damageDealt: number;
}

export interface WhenUnitTakesDamageContext {
  damageSource: Unit | PlayerId;
  target: Unit;
  damageTaken: number;
}

/** What a `dealt-heavy-damage` reaction just hit, so "a DIFFERENT unit or base" can exclude it. */
export interface DealtHeavyDamageContext {
  amount: number;
  /** The damaged unit's playId, or undefined when a base was hit. */
  damagedPlayId?: string;
  /** The damaged base's owner, or undefined when a unit was hit. */
  damagedBasePlayer?: PlayerId;
}

export interface WhenBaseDamagedContext {
  sourcePlayer: PlayerId;
  damageTaken: number;
}

export interface WhenUpgradeDetachedContext {
  detachedUpgradePlayId: string;
}

/** Context for a "when an opponent plays a card" reaction (e.g. SHD_172 Krayt Dragon). */
export interface CardPlayedContext {
  /** The printed cost of the card that was played — the damage amount for Krayt Dragon. */
  playedCardCost: number;
  /** The player who played the card (the opponent of the reacting unit's controller). */
  cardPlayer: PlayerId;
  /** The played unit's playId, when it entered an arena — Ravager (ASH_102) has it deal its own power. */
  playedPlayId?: string;
}
