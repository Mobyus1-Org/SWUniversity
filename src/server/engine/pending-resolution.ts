import type { Game } from "@/lib/engine/game";
import type { CurrentEffect, PlayerId, Unit as UnitInterface, Zones } from "@/lib/engine/core-models";
import type { GameDispatch } from "@/lib/engine/message-types";

// ---------------------------------------------------------------------------
// Pending resolution variants
// ---------------------------------------------------------------------------

export interface AttackTargetPending {
  type: "attack-target";
  attackerPlayId: string;
  source: string;
  continuation?: PendingResolution | null;
  saboteurApplied?: boolean;
}

export interface AbilityOptionPending {
  type: "ability-option";
  cardId: string;
  sourcePlayId?: string;
  /** Who is asked. Handlers that need the card's controller, where that differs, read sourcePlayer. */
  player: PlayerId;
  sourcePlayer?: PlayerId;
  helperText: string;
  yesLabel?: string;
  noLabel?: string;
  onYes?: PendingResolution | null;
  /** A value carried to the Yes-effect (e.g. the played card's cost for TWI_018 Quinlan Vos). */
  amount?: number;
  /**
   * A "may disclose" offer: answering Yes reveals cards from this player's hand (RevealFromHand),
   * whatever onYes then does. Set by every disclose that is a plain yes/no (SEC_038, SEC_065…).
   */
  revealsFromHand?: PlayerId;
  /**
   * Where "No" goes, when it isn't `continuation` (which Yes uses). LAW_014 Enfys Nest reacts only to
   * an On Attack ability that was USED — a declined "may" is not (CR 32.3) — so her offer is spliced
   * onto the Yes route of such an option while No keeps its original route.
   */
  declineContinuation?: PendingResolution | null;
  /** LAW_014 Enfys Nest's offer: the On Attack ability to use again, on the unit `sourcePlayId`. */
  reuseOnAttack?: { kind: "innate" | "upgrade" | "effect"; cardId: string; upgradePlayId?: string };
  /** HMW_060 Vice Admiral Rampart's offer: the base upgrade whose defeat he would replace. */
  replacedUpgradePlayId?: string;
  /** ASH_060 Cobb Vanth's offer: the unit just played, which gets the Shield token. */
  playedPlayId?: string;
  /** HMW_215 L3-37's offer: the discard-pile playId of the event that may be played again for free. */
  replayFromDiscardPlayId?: string;
  /**
   * An "If you do" damage clause that follows a defeat this offer may replace. CR 9.2: replaced or
   * not, the text before "If you do" counts as resolved, so it is dealt either way (HMW_171).
   */
  thenDealDamage?: { sourceCardId: string; targetPlayId: string; amount: number };
  continuation: PendingResolution | null;
}

export interface AbilityTargetPending {
  type: "ability-target";
  cardId: string;
  /** A multi-attack pick: the attacker before this one, when it may not be chosen again. */
  excludePlayId?: string;
  /**
   * What the player is choosing this target FOR, shown on the prompt. Needed wherever the choice
   * alone doesn't say what it will do — "Name a card" is meaningless without saying what naming
   * it costs the opponent.
   */
  helperText?: string;
  sourcePlayId?: string;
  /** Who chooses. Also who initiated the ability, unless sourcePlayer says otherwise. */
  player: PlayerId;
  /** The card's controller, when the chooser is their opponent. */
  sourcePlayer?: PlayerId;
  fromPlayIds: string[];
  fromChoices?: string[];
  /** Zones (e.g. ["Base"]) the target may be chosen from, surfaced to the UI for clickability. */
  fromZones?: Zones[];
  /** Allow the player to select multiple targets at once. */
  needsMultiple?: boolean;
  maxTargets?: number;
  /** A damage/heal amount carried to the effect when it isn't recomputable at apply time
   *  (e.g. SHD_172 Krayt Dragon deals damage equal to the played card's cost). */
  amount?: number;
  /**
   * HMW_049 Greater Sarlacc — "you may defeat any number of ready resources you control" while
   * playing `cardId` (already out of hand). This pick defeats one of them; `remaining` picks are
   * left, this one included. Once they are done the card is paid for at `fullCost` less its
   * per-resource discount for each of the `defeated`, and put into play.
   */
  resourceDefeatPlay?: { fullCost: number; remaining: number; defeated: number };
  /**
   * `fromPlayIds` are units in play, snapshotted when the prompt was built. A prompt queued behind
   * another ability (Val's When Defeated behind her own Bounty) can outlive some of them, so the
   * dispatch exit drops any that have left play, and skips the prompt once none remain. See
   * mandatoryUnitTarget.
   */
  unitsInPlay?: boolean;
  /**
   * HMW_105 Nute Gunray — "Each friendly unit deals 1 damage to a DIFFERENT enemy unit." One prompt
   * per friendly unit, in turn: `sourcePlayId` is the one acting now, `queue` the friendly units
   * still to go, and `hit` the enemy units already chosen (which later prompts must not offer).
   */
  damageChain?: { queue: string[]; hit: string[] };
  continuation: PendingResolution | null;
}

export interface LeaderActionPending {
  type: "leader-action";
  player: PlayerId;
}

export interface WhenDefeatedChoicePending {
  type: "when-defeated-choice";
  defeatedCardId: string;
  defeatedPlayId: string;
  controlledBy: PlayerId;
  /**
   * Where the card goes if the player DECLINES. Set for a card whose accept branch puts it back
   * into play itself and which is therefore skipped by the ordinary leave-play routing (Luke
   * JTL_094's eject) — without it, declining drops the card out of the game entirely.
   */
  discardToOnDecline?: PlayerId;
  options: string[];
  continuation?: PendingResolution | null;
}

/**
 * A card's "Choose one:" — the player picks one of N modes, each identified by a stable
 * id and shown with a human label. Unlike WhenDefeatedChoicePending (whose options are
 * self-contained encoded effects), a mode here may resolve into a further pending, so the
 * per-card handler decides what each id does.
 */
export interface ChooseOnePending {
  type: "choose-one";
  cardId: string;
  player: PlayerId;
  options: { id: string; label: string }[];
  /** Card-specific payload the chosen mode needs (e.g. Yoda's held card). Must stay serializable. */
  data?: Record<string, string | number>;
  continuation: PendingResolution | null;
}

/**
 * JTL_002 Grand Admiral Thrawn: "When you use a 'When Defeated' ability: You may exhaust this
 * leader (deployed: once each round instead). If you do, use that ability again."
 *
 * Raised *after* the When Defeated ability has resolved. The defeated unit has already left the
 * arena, so a snapshot of it rides along and the ability is re-derived from that on replay.
 */
export interface ThrawnReplayPending {
  type: "thrawn-replay";
  /** Thrawn's controller — the player who used the When Defeated ability. */
  player: PlayerId;
  /** Snapshot of the defeated unit, so its ability can be resolved a second time. */
  defeatedUnit: UnitInterface;
  /** true = deployed side (free, once per round); false = leader side (exhaust as the cost). */
  deployed: boolean;
  /** Whether the unit died to combat damage — a replay must see what the original saw (ASH_028). */
  causedByCombatDamage?: boolean;
  /**
   * JTL_169 Shadow Caster: this offer is HIS reuse, not Thrawn's — "You may use all of its 'When
   * Defeated' abilities again." No cost, no once-a-round limit. The playId of the Shadow Caster.
   */
  shadowCasterPlayId?: string;
  continuation: PendingResolution | null;
}

/**
 * "Put a card from your hand on the top or bottom of your deck" (Yoda TWI_004).
 * Step 1 picks the card; the top/bottom choice follows as a ChooseOnePending.
 */
export interface HandToDeckPending {
  type: "hand-to-deck";
  cardId: string;
  player: PlayerId;
  /** TS26_39 Captain Vaughn — "put a card from your hand on top of your deck": a fixed end, so no top/bottom question. */
  destination?: "top" | "bottom";
  continuation: PendingResolution | null;
}

export interface DiscardFromHandPending {
  type: "discard-from-hand";
  targetPlayer: PlayerId;
  count: number;
  continuation: PendingResolution | null;
  /** SOR_167 Force Throw: if set, after discard capture cost and offer Force damage. */
  forceThrowControllerPlayer?: PlayerId;
  /** JTL_014 Admiral Trench: only cards costing this much or more may be discarded. */
  minCost?: number;
  /** JTL_014 Admiral Trench: after the discard, draw a card for this player ("if you do, draw a card"). */
  thenDrawForPlayer?: PlayerId;
  /** LOF_001 Kylo Ren: draw for this player only if the discarded card was an upgrade. */
  thenDrawIfUpgradeFor?: PlayerId;
  /** SEC_178 Pursue the Lead: a Spy token for `player` if the discarded card costs `maxCost` or less. */
  thenCreateSpyIfCostAtMost?: { player: PlayerId; maxCost: number };
  /** HMW_166 Gungi — "If you do, ready this unit": the unit readied once a card is discarded. */
  thenReadyPlayId?: string;
  /** LAW_084 Krrsantan — "Action [discard 2 cards]: Return this unit to your hand": returned once the discard cost is paid. */
  thenReturnUnitToHand?: { playId: string; sourceCardId: string };
  /** HMW_010 Tarfful: after the discard COST is paid, this player creates a Beast token. */
  thenCreateBeastFor?: PlayerId;
  /** LAW_236 Bix Caleen: after the discard, this player creates a Credit token. */
  thenCreateCreditFor?: PlayerId;
  /** SEC_198 Bail Organa: after the discard, this player creates a Spy token. */
  thenCreateSpyFor?: PlayerId;
  /** SEC_008 Bail Organa: once both discards (his deploy cost) are paid, this player's leader deploys. */
  thenDeployLeader?: PlayerId;
  /**
   * IC27_167 Lando Calrissian — "resource up to N cards from your hand": the same hand pick as an
   * up-to discard, but each chosen card goes to the resource zone instead. Holds the source card id.
   */
  resourceInstead?: string;
  /** HMW_044 Ima-Gun Di: once the card from hand is resourced, resource the top card of the deck too. */
  thenResourceTopCard?: boolean;
  /**
   * IC27_144 Jango Fett: "If you do, return an event from your discard pile to your hand." Picked
   * after the discard, so the card just discarded is itself a legal choice. Holds the source card id.
   */
  thenReturnEventFor?: string;
  /** IC27_145 Poggle the Lesser: after the discard, the next card this player plays this phase costs `amount` less. */
  thenNextCardDiscount?: { amount: number; sourceCardId: string };
  /** ASH_172 Razor Crest: after the discard, give the named unit a ForAttack power buff ("if you do, this unit gets +X/+0 for this attack"). */
  thenAttackBuff?: { cardId: string; playId: string; amount: number };
  /**
   * SHD_153 Poe Dameron: "discard UP TO N" rather than exactly N. The player ends the step early
   * by sending an empty target selection; without this an empty selection is rejected.
   */
  upTo?: boolean;
  /**
   * SHD_153 Poe Dameron: after the discard step ends, run that many mode choices for this card.
   * Paired with `discardedSoFar`, which counts what was actually discarded.
   */
  thenChooseModes?: string;
  /** SHD_153 Poe Dameron: how many cards this discard step has taken so far. */
  discardedSoFar?: number;
  /**
   * LAW_011 Darth Vader (deployed): after an "any number" discard, deal damage equal to the number
   * discarded to a unit or base. Holds the source card id; the count travels as the target's
   * `amount`.
   */
  thenDamageEqualToDiscarded?: string;
  /**
   * SHD_099 Echo (Restored): after the discard, give 2 Experience tokens to a unit in play whose
   * NAME matches the discarded card. The name is only known once the card is chosen, so the
   * follow-up prompt is built inside the discard handler. Value is the source cardId, for logging.
   */
  thenXpSameNameFor?: string;
  /**
   * ASH_148 Ninth Sister: after the opponent discards, this player MAY deal damage equal to the
   * discarded card's printed cost, divided among any number of units. Holds that player's id.
   */
  thenSpreadDamageEqualToCostFor?: PlayerId;
  /**
   * JTL_201 Ahsoka Tano: after the opponent discards, "if it's a unit, you may exhaust a unit".
   * Holds the player who may exhaust. Read against the card actually discarded.
   */
  thenMayExhaustIfUnitFor?: PlayerId;
}

/**
 * JTL_014 Admiral Trench — When Deployed: reveal the top 4 cards, the opponent discards 2 of them,
 * then Trench's controller draws 1 of the remaining cards and discards the other. A two-stage
 * choice over the same revealed set (opponent discards first, then the controller draws).
 */
export interface TrenchRevealPending {
  type: "trench-reveal";
  cardId: string;
  /** Trench's controller — owner of the revealed cards (they go to this player's discard/hand). */
  player: PlayerId;
  /** Who chooses at this stage. */
  chooser: PlayerId;
  stage: "opponent-discard" | "self-draw";
  revealed: Array<{ tempId: string; cardId: string }>;
  continuation: PendingResolution | null;
}

/**
 * The attack target has already been chosen; combat is ready to execute.
 * Used as a continuation after on-attack triggers resolve so that combat
 * fires automatically without asking for a target again.
 */
export interface ResolveAttackPending {
  type: "resolve-attack";
  /** SHD_241 Kragan Gorr / TS26_78 Barriss Offee reactions to the declared attack, each offered once. */
  kraganOffered?: boolean;
  barrissOffered?: boolean;
  attackerPlayId: string;
  target: { type: "unit"; playId: string } | { type: "base"; player: PlayerId };
  continuation: PendingResolution | null;
  /** Set when Saboteur was already resolved before combat (prevents double-stripping). */
  saboteurApplied?: boolean;
  /**
   * `<protector>:<playId>` pairs already offered a damage prevention (ASH_062, SEC_101) for this
   * attack. Both combatants can be covered, a unit can be covered twice, and every answer resumes
   * the same attack, so without this the same player would be asked again on each resume.
   */
  preventionOffered?: string[];
  /**
   * Set once HMW_014 Wicket's "when a friendly unit attacks a unit that costs more than it"
   * reaction has been offered for this attack. The offer is consulted at both points that hand an
   * attack off to combat, so without this the second one would ask again after the first answer.
   */
  wicketOffered?: boolean;
  /**
   * Set once the defending unit's own "When this unit is attacked" ability (whenAttackedOffer) has
   * been offered for this attack; like Wicket, it is consulted at both hand-offs to combat.
   */
  whenAttackedOffered?: boolean;
  /** ASH_210 DDC Defender's On Defense offer has been made for this attack. */
  defenderUpgradesOffered?: boolean;
  /** SEC_052 Diplomatic Immunity's disclose has been offered for this attack. */
  immunityOffered?: boolean;
  /**
   * Set once the defending unit's automatic "On Defense" ability has fired for this attack (LAW_121 Canto
   * Bight Security). It is automatic, so it cannot ride on whenAttackedOffered, which is only set when an
   * offer is returned.
   */
  onDefenseDone?: boolean;
  /**
   * Set once the attacker's Restore has healed for this attack (restoreBeforeCombat). Restore is
   * applied at the hand-off to combat so that reactions to the heal (IC27_026 Darth Sidious) can
   * prompt and still resolve before combat damage; every resume re-enters that hand-off.
   */
  restoreApplied?: boolean;
  /**
   * Set once IC27_147 Asajj Ventress (Death From Above) has been offered for this attack — one
   * replacement per attack, and every resume re-enters the hand-off that asks.
   */
  asajjOffered?: boolean;
  /**
   * The attacker's attack-scoped effects as the attack target was chosen — what the ability that
   * started the attack put on it ("+2/+0 for this attack", abilities granted for this attack,
   * after-attack riders). Captured BEFORE any On Attack resolves. If IC27_147 Asajj Ventress
   * replaces the attacker, exactly these move to her; anything applied later stays (attackRiderKey).
   */
  attackRiders?: string[];
}

export interface OnAttackTriggerEntry {
  cardId: string;  // upgrade/card ID, or "saboteur" for the Saboteur keyword
  label: string;
}

/** Player must choose which On Attack ability to resolve first when 2+ triggers are pending. */
export interface OnAttackOrderPending {
  type: "on-attack-order";
  attackerPlayId: string;
  player: PlayerId;
  triggers: OnAttackTriggerEntry[];
  continuation: ResolveAttackPending;
}

/** Waiting for the player to choose a unit to attach a played upgrade to. */
export interface UpgradeTargetPending {
  /** LAW_245 Salvaged Materials: defeat the attached upgrade at the start of the next regroup phase. */
  defeatAtRegroup?: boolean;
  type: "upgrade-target";
  upgradeCardId: string;
  player: PlayerId;
  fromPlayIds: string[];
  /**
   * SHD_174 Hotshot DL-44 Blaster — "When played USING SMUGGLE: Attack with attached unit."
   * The trigger fires after the attach, so how the upgrade was played has to survive the prompt.
   */
  viaSmuggle?: boolean;
  /**
   * Set when the upgrade's aspect penalty depends on its host (SHD_126 The Darksaber, a Lightsaber
   * on TWI_034 General Grievous). Nothing was paid at play time; the chosen host decides whether
   * `waived` or `full` is charged when it is attached.
   */
  deferredCost?: { full: number; waived: number; waivedHostPlayIds: string[] };
  /** SEC_003 Lama Su — "If you do, deal 1 damage to that unit": dealt to the host on attach. */
  thenDamageHost?: { amount: number; sourceCardId: string };
  /**
   * What resumes once the upgrade is attached and its reactions have drained (SEC_003 Lama Su's
   * deployed side plays one mid-attack). Honoured on the ordinary exit; an upgrade whose own When
   * Played raises a prompt hands that prompt back instead.
   */
  continuation?: PendingResolution | null;
}

/** Uniqueness rule: player must defeat one copy when a duplicate unique enters play. */
export interface DefeatCopyPending {
  type: "defeat-copy";
  eligiblePlayIds: string[];
  // Context for resuming the entering unit's own entry (Shielded, Ambush, When Played,
  // reactions) AFTER the duplicate is defeated. Uniqueness must interrupt and resolve
  // first, so none of these fire until the player has chosen a copy to defeat.
  enteringPlayId?: string;
  enteringCardId?: string;
  enteringPlayer?: PlayerId;
  enteringInjectEffect?: Omit<CurrentEffect, "targetPlayId">;
  /**
   * HMW_016 Maul — "Then, defeat it." The ability that played this unit also defeats it, and
   * uniqueness interrupting the entry must not swallow that: the defeat is carried across the
   * prompt and applied once the duplicate is resolved (unless the player defeated the entering
   * copy itself, in which case there is nothing left to defeat).
   */
  enteringDefeatAfter?: { sourceCardId: string };
  /** SEC_018 DJ — "The chosen unit captures it", carried across the uniqueness prompt the same way. */
  enteringCaptureAfter?: { captorPlayId: string; sourceCardId: string };
  /** HMW_048 Vernestra Rwoh — When Played abilities the entering unit gained as it was played. */
  enteringGrantedWhenPlayed?: string[];
  // Downstream resolution to run once uniqueness (and the entering unit's triggers) is
  // fully resolved — used when a duplicate arises mid-way through a larger effect (e.g.
  // multiple copies entering via a deck-search "play").
  continuation?: PendingResolution | null;
}

/** Capture step 1: choose which friendly unit will act as the captor. */

/** Optional bounty collection prompt — shown to the opponent of the defeated/captured unit's controller. */
export interface BountyPending {
  type: "bounty";
  /** The card that carries this bounty (for display in the prompt). */
  cardId: string;
  /** The player who may collect (always the opponent of the bounty unit's controller). */
  collectingPlayer: PlayerId;
  /**
   * The unit that carried the bounty, captured at the moment it left play. Only bounties that act
   * on the card itself need it (SHD_226 Unrefusable Offer replays it); `targetPlayId` is how the
   * card is located afterwards, in the owner's discard or in a capture zone.
   */
  targetCardId?: string;
  targetPlayId?: string;
  targetOwner?: PlayerId;
  continuation: PendingResolution | null;
}

/** Generic "pick a card from hand to play" — cardId identifies validation + execution logic. */
export interface PlayFromHandPending {
  type: "play-from-hand";
  /** Card granting this ability (e.g. "SOR_022" for ECL, "TWI_005" for Count Dooku). */
  cardId: string;
  player: PlayerId;
  /**
   * Hand index already used by an earlier step of a multi-card reveal. A disclose needs the
   * icons spread across *different* cards, so the same card can't be revealed twice.
   */
  excludeHandIndex?: number;
  /** A multi-icon disclose: the aspect icons still to be shown, and the hand cards already used. */
  discloseNeeds?: string[];
  discloseUsed?: number[];
  /** The unit whose ability this is, when the play is made onto it (LOF_150 Cin Drallig). */
  sourcePlayId?: string;
  /** LOF_005 Morgan Elsbeth: the chosen attacked unit whose keyword the played card must share. */
  sharesKeywordWithCardId?: string;
  sharesKeywordWithPlayId?: string;
  sharesKeywordWithPlayer?: PlayerId;
  /** LOF_005 Morgan Elsbeth: play the chosen unit for this many resources less. */
  costReduction?: number;
  /** SEC_018 DJ: the friendly unit that captures the unit played this way. */
  captorPlayId?: string;
  /** SEC_129 With Thunderous Applause: the unit already given +2/+2 — the disclosed bonus goes to another. */
  firstChosenPlayId?: string;
  /** Hand indices that may be chosen, when only some cards qualify (JTL_155: Vehicle units). */
  eligibleHandIndices?: number[];
  /** An empty selection declines ("Choose nothing") instead of being rejected. */
  optional?: boolean;
  /** HMW_008 General Grievous: how many unit plays are left in this ability, this one included. */
  remainingPlays?: number;
  /** LOF_016 Qui-Gon Jinn: the played unit's printed cost must be at most this (cost < returned unit). */
  maxCost?: number;
  /** LOF_016 Qui-Gon Jinn: the played unit must NOT have this aspect (non-Villainy). */
  excludeAspect?: string;
  /** LOF_016 Qui-Gon Jinn: play the chosen unit for free (ignore its cost entirely). */
  freePlay?: boolean;
  /** LOF_016 Qui-Gon Jinn (deployed): the attack pipeline to resume after the free play resolves. */
  continuation?: PendingResolution | null;
  /**
   * TWI_089 Consolidation of Power — the chosen units, defeated whether or not a unit is played
   * ("Then, defeat the chosen units"). Carried here so the decline path can find them too.
   */
  thenDefeatPlayIds?: string[];
}

/** Step 1 of Exploit: prompt the playing player whether to use Exploit. */
export interface ExploitOptionPending {
  type: "exploit-option";
  /** The card being played (already removed from hand). */
  cardId: string;
  playingPlayer: PlayerId;
  /** Pre-computed Exploit amount (report mode — NOT consumed yet). */
  exploitAmount: number;
  /** Full cost before any Exploit reduction. */
  fullCost: number;
}

/** Step 2 of Exploit: player picks up to exploitAmount friendly units to defeat. */
export interface ExploitTargetPending {
  type: "exploit-target";
  cardId: string;
  playingPlayer: PlayerId;
  /** Maximum units that may be defeated (consumed Dooku effect, final amount). */
  exploitAmount: number;
  fullCost: number;
  /** PlayIds of all friendly units eligible to be exploited. */
  fromPlayIds: string[];
}

/**
 * Everything needed to replay the dispatch that raised a Credit prompt.
 *
 * The engine reaches a Credit prompt by speculatively running `replayDispatch`,
 * hitting a payment the player has a real choice about, and rolling back.
 * Answering the prompt re-runs `replayDispatch` from the top with the decision
 * appended to `decisions`, so the payment site itself never learns Credits exist.
 */
interface CreditPaymentBase {
  /** The card or ability whose cost is being paid — used for prompt text only. */
  cardId: string;
  playingPlayer: PlayerId;
  /** Full resource cost before any Credit reduction. */
  fullCost: number;
  /** min(Credits controlled, fullCost) — the most Credits worth defeating. */
  maxUseful: number;
  /** max(0, fullCost - ready resources) — Credits that must be defeated regardless. */
  minForced: number;
  /** Which payment of the replayed dispatch this is (0-based). */
  paymentIndex: number;
  replayDispatch: GameDispatch;
  replayPending: PendingResolution | null;
  /** Decisions already made for earlier payments of this same dispatch. */
  decisions: (number | null)[];
}

/**
 * Step 1 of Credit payment: ask whether to defeat Credit tokens for a {1R}
 * discount while paying a cost. Resolved via "choose-option" (Yes/No), where
 * "No" means "defeat only the forced minimum" (usually zero).
 */
export interface CreditPaymentOptionPending extends CreditPaymentBase {
  type: "credit-payment-option";
}

/**
 * Step 2 of Credit payment (only when more than one amount is available): pick
 * how many Credits to defeat, minForced..maxUseful. Resolved via "choose-option"
 * with the number as a string.
 */
export interface CreditPaymentAmountPending extends CreditPaymentBase {
  type: "credit-payment-amount";
}

/** Plot mechanic step 1: ask whether to use Plot before or after When Deployed. */
export interface PlotOrderPending {
  type: "plot-order";
  player: PlayerId;
  leaderCardId: string;
  plotResourcePlayIds: string[];
}

/** Plot mechanic step 2: player selects which Plot card in resources to play (or passes with empty targetPlayIds). */
export interface PlotWindowPending {
  type: "plot-window";
  player: PlayerId;
  leaderCardId: string;
  plotResourcePlayIds: string[];
  fireWhenDeployedAfter: boolean;
}

/** Auto-resolving continuation that fires the leader's When Deployed effect after Plot window closes. */
export interface WhenDeployedPending {
  type: "when-deployed";
  leaderCardId: string;
  player: PlayerId;
}

/** Prompt when a Piloting card can be played either as a unit or as a pilot upgrade. */
export interface PilotingOptionPending {
  type: "piloting-option";
  /** The card being played. For "hand": already removed from hand. For "leader": the leader cardId. */
  cardId: string;
  playingPlayer: PlayerId;
  /** Unit play cost (base + aspect penalty). For "leader": already exhausted. */
  unitCost: number;
  /** Pilot play cost (piloting base + aspect penalty). For "leader": already exhausted. */
  pilotingCost: number;
  /** "hand" = from hand (cost not yet paid). "leader" = epic action deploy (cost already paid). */
  source: "hand" | "leader";
}

/**
 * Presented when the triggerBag has 2+ simultaneous triggers (e.g. Ambush + When Played).
 * The player picks one label to resolve first; the rest stay in the bag.
 */
export interface TriggerOrderPending {
  type: "trigger-order";
  triggers: Array<{
    label: string;
    triggerType: string;
    cardId: string;
    playId?: string;
    fromPlayer: PlayerId;
  }>;
}

/**
 * CR 7.6.10 — when triggered abilities from both players wait at the same time, the active
 * player chooses which player resolves their whole stack first ("Mine" vs "Theirs").
 */
export interface TriggerPlayerOrderPending {
  type: "trigger-player-order";
  activePlayer: PlayerId;
  /**
   * Set when the two stacks are already-built chains rather than triggers in the bag: a defeated
   * unit's Bounty (collector's) and its own When Defeated (controller's), see defeatUnit. "Mine"
   * runs `mine` then `theirs`; "Theirs" the reverse; `continuation` follows both.
   */
  mine?: PendingResolution;
  theirs?: PendingResolution;
  continuation?: PendingResolution | null;
}


/** Spread N damage simultaneously across eligible units. */
export interface SpreadDamagePending {
  type: "spread-damage";
  cardId: string;
  player: PlayerId;
  totalDamage: number;
  /** true = "you may" (0 or all, never partial). false = must assign exactly totalDamage. */
  optional: boolean;
  eligiblePlayIds: string[];
  continuation: PendingResolution | null;
}

/**
 * Distribute N token upgrades among eligible units, several allowed on one unit
 * (Helgait ASH_195: "distribute Advantage tokens equal to this unit's power among friendly units").
 * Reuses the spread-damage assignment payload; `optional` means 0 or all, never partial.
 */
export interface SpreadTokensPending {
  type: "spread-tokens";
  cardId: string;
  player: PlayerId;
  totalTokens: number;
  optional: boolean;
  eligiblePlayIds: string[];
  /**
   * Which token is handed out. Defaults to "advantage" — every card using this prompt before
   * HMW_071 Ravage spread Advantage tokens, so the field is optional to leave them untouched.
   */
  tokenKind?: "advantage" | "weakness";
  /**
   * "Distribute UP TO N" rather than "distribute N": any total from 0 to totalTokens is legal.
   * Without this the prompt is all-or-nothing, which would reject a legal 1-of-3 distribution.
   */
  allowPartial?: boolean;
  continuation: PendingResolution | null;
}

/**
 * A side effect applied after the heal total is known.
 * "deal-healed-to-self" — deal the healed amount to a predetermined target (e.g. Redemption rebounding damage to itself).
 * "deal-healed-to-unit" — surface a SpreadDamage prompt so the player picks where to deal the healed amount.
 * "deal-healed-to-own-base" — deal the healed amount to the ability controller's own base (Satine Kryze).
 */
export type AfterHealEffect =
  | { type: "deal-healed-to-self"; targetPlayId: string }
  | { type: "deal-healed-to-unit"; eligiblePlayIds: string[]; optional: boolean }
  | { type: "deal-healed-to-own-base" };

/** Spread up to N heal across any eligible units and/or bases. Each target can receive at most its current damage. Total ≤ maxHeal. */
export interface SpreadHealPending {
  type: "spread-heal";
  cardId: string;
  player: PlayerId;
  maxHeal: number;
  eligiblePlayIds: string[];
  /** When set, applied after the heal total is resolved (e.g. deal healed amount somewhere). */
  afterHeal?: AfterHealEffect;
  continuation: PendingResolution | null;
}

/** Return up to N units from the discard pile to hand (e.g. Admiral Trench TWI_086). */
export interface ReturnFromDiscardPending {
  type: "return-from-discard";
  cardId: string;
  player: PlayerId;
  maxCount: number;
  eligiblePlayIds: string[];
  /**
   * "It costs N resources less" for cards that PLAY the chosen card (TWI_189, HMW_204). Carried on
   * the pending so the offer's affordability filter and the payment use the same number.
   */
  costReduction?: number;
  /**
   * HMW_048 Vernestra Rwoh — the chosen units are an ADDITIONAL COST of playing `cardId`, which is
   * already out of hand; this is the resource cost still to pay once they are chosen.
   */
  playCost?: number;
  /** "You may return…" (IC27_003): an empty selection declines ("Choose nothing"). */
  optional?: boolean;
  /** The unit whose ability this is, when its own text acts on it afterwards (IC27_066 Talzin). */
  sourcePlayId?: string;
  continuation: PendingResolution | null;
}

/**
 * First step for "deal X indirect damage to a player" effects: the source player
 * chooses whether to target themselves or their opponent.
 */
export interface ChooseIndirectTargetPending {
  type: "choose-indirect-target";
  cardId: string;
  sourcePlayer: PlayerId;
  totalDamage: number;
  /** JTL_218 Guerilla Soldier: carried through to the IndirectDamagePending this becomes. */
  readyUnitIfBaseDamaged?: string;
  /** JTL_222 Kimogila Heavy Fighter: "Exhaust each unit damaged this way" — carried to the IndirectDamagePending. */
  exhaustDamagedUnits?: boolean;
  sourcePlayId?: string;
  /**
   * Carried through to the IndirectDamagePending this becomes. Required for any indirect effect
   * that fires mid-resolution — a When Defeated (JTL_162) leaves an attack and other triggers
   * queued behind it, and dropping the tail there strands the attack.
   */
  continuation: PendingResolution | null;
}

/**
 * Indirect damage: the targetPlayer assigns totalDamage unpreventably among
 * their own units and/or base. Shields are NOT removed (CR 8.36.2).
 */
export interface IndirectDamagePending {
  type: "indirect-damage";
  cardId: string;
  sourcePlayer: PlayerId;
  targetPlayer: PlayerId;
  totalDamage: number;
  eligibleUnitPlayIds: string[];
  /**
   * The unit whose ability dealt this, when there is one. CR 8.35.4 keeps indirect damage
   * attributed to that unit, and JTL_171 Targeting Computer grants the assign-override per unit
   * rather than per player. Absent for events.
   */
  sourcePlayId?: string;
  /** JTL_152 Tactical Heavy Bomber: "If a base is damaged this way, draw a card" — the source player draws. */
  drawIfBaseDamaged?: boolean;
  /** JTL_218 Guerilla Soldier: "If a base is damaged this way, ready this unit" — the playId to ready. */
  readyUnitIfBaseDamaged?: string;
  /** JTL_222 Kimogila Heavy Fighter: "Exhaust each unit damaged this way." */
  exhaustDamagedUnits?: boolean;
  continuation: PendingResolution | null;
}

/** Give an Experience token to each of up to N chosen units (e.g. General Tagge SOR_080). */
/**
 * Multi-select constrained by a running BUDGET over live remaining HP, rather than by count or
 * printed cost — ASH_053 Pre Vizsla (any number, total 6 or less) and TWI_187 Cad Bane (up to 3,
 * total 8 or less).
 *
 * The budget is spent against CurrentHP (TotalHP minus damage), so a big damaged unit can fit
 * where its printed HP never would. Selecting nothing is always legal.
 */
export interface BudgetSelectPending {
  type: "budget-select";
  cardId: string;
  player: PlayerId;
  eligiblePlayIds: string[];
  /** Omitted means "any number" — only the budget limits the selection. */
  maxCount?: number;
  /** Budget on the chosen units' combined LIVE remaining HP (ASH_053, TWI_187). */
  maxTotalRemainingHp?: number;
  /** Budget on the chosen units' combined PRINTED cost (IC27_123 Jyn Erso). */
  maxTotalCost?: number;
  /** Budget on the chosen units' combined LIVE power (HMW_094 Sando Aqua Monster). */
  maxTotalPower?: number;
  /** The unit whose ability this is, when the resolution needs it (Sando damages himself). */
  sourcePlayId?: string;
  /** "In the same arena" (IC27_159 Princess Leia): every chosen unit must share one arena. */
  sameArena?: boolean;
  /**
   * HMW_125 The Marauder — this selection is part of PAYING for `cardId` (already out of hand):
   * its cost before the per-unit discount. Resolving it pays and plays the card.
   */
  playingFullCost?: number;
  continuation: PendingResolution | null;
}

export interface GiveXpMultiplePending {
  type: "give-xp-multiple";
  cardId: string;
  player: PlayerId;
  maxCount: number;
  eligiblePlayIds: string[];
  continuation: PendingResolution | null;
}

/**
 * Deck search: player picks any number of eligible cards from the top N of their deck; the rest go to the bottom in a random order.
 * Options include:
 * maxChoices: maximum number of cards the player can choose, regardless of cost
 * maxCombinedCost: maximum total cost of chosen cards, regardless of number (eg. SOR_087 or SOR_104)
 * costModifier: Each chosen card is played for free (or at reduced cost) 'free' | number (usually less than 0)
 */
export interface DeckSearchPending {
  type: "deck-search";
  cardId: string;
  player: PlayerId;
  /** All top-N cards extracted from the deck (in original order, last = top). */
  topCards: Array<{ tempId: string; cardId: string }>;
  /** Subset of topCards that are eligible to pick (eg. Villainy units with cost ≤ maxCombinedCost). */
  eligibleChoices: Array<{ tempId: string; cardId: string; cost: number }>;
  maxChoices?: number;
  maxCombinedCost?: number;
  costModifier?: 'free' | number;
  /** When true, chosen cards are NOT revealed before being drawn/played. Default behaviour is to reveal. */
  dontReveal?: boolean;
  /** What happens to chosen cards: "play" = enter arena, "draw" = go to hand, "scry" = selected go to bottom of deck, unchosen stay on top, "discard" = go to the discard pile. */
  action: "play" | "draw" | "scry" | "discard" | "resource";
  /**
   * With action "discard": for this phase, the searching player may play each discarded card from
   * their discard pile for free (SHD_115 Cobb Vanth).
   */
  freePlayFromDiscard?: boolean;
  /** TWI_201 Aid from the Innocent: the discarded cards may be played this phase for this much less. */
  discardPlayDiscount?: number;
  /** SHD_194 Triple Dark Raid / LAW_074 Maz Kanata: the chosen unit is played this much cheaper, enters ready and leaves later. */
  playDiscount?: number;
  /** ASH_090 Reforge: the unit the found upgrade is played on. */
  hostPlayId?: string;
  continuation?: PendingResolution | null;
}

/**
 * Mill N cards from the top of millingPlayer's deck into their discard pile.
 * Processed inline (no client round-trip). Always transitions to a MillResultPending
 * so card-specific post-mill effects can be applied without coupling logic into this type.
 */
export interface MillPending {
  type: "mill";
  cardId: string;
  /** Player who controls the effect (chooses any follow-up targets). */
  player: PlayerId;
  /** Player whose deck is milled. */
  millingPlayer: PlayerId;
  count: number;
  continuation: PendingResolution | null;
}

/**
 * Produced by processMill after cards are moved to discard.
 * Processed inline — carries the milled card IDs so card-specific effects
 * (damage thresholds, aspect counting, etc.) can be resolved in a switch.
 */
export interface MillResultPending {
  type: "mill-result";
  cardId: string;
  player: PlayerId;
  milledCardIds: string[];
  continuation: PendingResolution | null;
}

/**
 * Don't Get Cocky (SOR_223): player reveals cards one at a time, choosing to stop or continue up to 7.
 * If combined cost ≤ 7, deal that damage to targetPlayId.
 */
export interface DontGetCockyPending {
  type: "dont-get-cocky";
  cardId: string;
  player: PlayerId;
  targetPlayId: string;
  revealedCards: Array<{ tempId: string; cardId: string; cost: number }>;
}

/**
 * Bamboozle (SOR_199) alternate-cost prompt: ask whether to discard a Cunning card
 * instead of paying the event's resource cost.
 */
export interface BamboozleAltCostPending {
  type: "bamboozle-alt-cost";
  playingPlayer: PlayerId;
  fullCost: number;
  /** Hand indices of Cunning cards eligible for the alternate cost (after Bamboozle removed). */
  cunningHandIndices: number[];
}

/**
 * Second step when the player chooses the alternate cost: pick which Cunning card to discard.
 */
export interface BamboozleAltCostDiscardPending {
  type: "bamboozle-alt-cost-discard";
  playingPlayer: PlayerId;
  /** Hand indices of the Cunning cards the player may discard (pre-validated). */
  eligibleHandIndices: number[];
}

/**
 * "Choose two, in any order" prompt for the four aspect event cards
 * (SOR_058 Vigilance, SOR_107 Command, SOR_155 Aggression, SOR_203 Cunning).
 * remainingEffects.length === 4 → first pick; === 3 → second pick.
 */
export interface ChooseAspectEffectPending {
  type: "choose-aspect-effect";
  cardId: string;
  player: PlayerId;
  remainingEffects: string[];
  continuation: PendingResolution | null;
}

export type PendingResolution =
  | DontGetCockyPending
  | AttackTargetPending
  | AbilityOptionPending
  | AbilityTargetPending
  | LeaderActionPending
  | WhenDefeatedChoicePending
  | ChooseOnePending
  | ThrawnReplayPending
  | HandToDeckPending
  | DiscardFromHandPending
  | TrenchRevealPending
  | ResolveAttackPending
  | UpgradeTargetPending
  | DefeatCopyPending
  | BountyPending
  | ExploitOptionPending
  | ExploitTargetPending
  | CreditPaymentOptionPending
  | CreditPaymentAmountPending
  | PilotingOptionPending
  | PlotOrderPending
  | PlotWindowPending
  | WhenDeployedPending
  | TriggerOrderPending
  | TriggerPlayerOrderPending
  | SpreadDamagePending
  | SpreadTokensPending
  | OnAttackOrderPending
  | ReturnFromDiscardPending
  | BudgetSelectPending
  | GiveXpMultiplePending
  | ChooseIndirectTargetPending
  | IndirectDamagePending
  | SpreadHealPending
  | PlayFromHandPending
  | DeckSearchPending
  | PeekHandPending
  | ViewCardsPending
  | MillPending
  | MillResultPending
  | RevealFromHandPending
  | RevealDiscardPending
  | BamboozleAltCostPending
  | BamboozleAltCostDiscardPending
  | ChooseAspectEffectPending;

/**
 * Player selects up to maxCount cards (by hand index) from eligibleIndices to reveal.
 * Each revealed card gives 1 XP to the unit at sourcePlayId.
 */
export interface RevealFromHandPending {
  type: "reveal-from-hand";
  cardId: string;
  player: PlayerId;
  /** Hand indices of cards eligible to reveal (filtered by required aspect). */
  eligibleIndices: number[];
  maxCount: number;
  /** Play ID of the unit receiving XP tokens. */
  sourcePlayId: string;
  continuation: PendingResolution | null;
}

/**
 * Reveal top N cards of the active player's deck. The player may discard any subset; the rest return to the top of the deck in their original order.
 * The triggering effect (e.g. damage per Heroism card) is applied before this pending is created.
 */
export interface RevealDiscardPending {
  type: "reveal-discard";
  cardId: string;
  player: PlayerId;
  /** All revealed cards, in order from bottommost to topmost (last = top of deck). tempId = array index as string. */
  revealedCards: Array<{ tempId: string; cardId: string }>;
  /** Continuation fired after discard choices are resolved. */
  continuation: PendingResolution | null;
}

/**
 * The player looks at some cards and clicks OK; then `cardId`'s effect finishes (see the view-cards
 * branch of the choose-option handler). JTL_041 Annihilator shows the searched deck before the
 * named cards are discarded from it.
 */
export interface ViewCardsPending {
  type: "view-cards";
  cardId: string;
  player: PlayerId;
  helperText: string;
  /** Card ids shown, top of deck first. */
  cards: string[];
  /** Whose cards these are. */
  viewedPlayer: PlayerId;
  /** JTL_041: the name whose cards are discarded once the view is acknowledged. */
  matchTitle?: string;
  /** JTL_041: the unit defeated after that discard. */
  thenDefeatPlayId?: string;
  continuation: PendingResolution | null;
}

export interface PeekHandPending {
  type: "peek-hand";
  /** The player doing the peeking (choosing which card to discard, if applicable). */
  peekingPlayer: PlayerId;
  /** The player whose hand is being peeked. */
  targetPlayer: PlayerId;
  /** If true, the peeking player must choose one card from the target hand to discard. */
  mustDiscard: boolean;
  /** If set, only cards of this type are eligible to be discarded. */
  discardFilter?: "non-unit" | "event" | "unit";
  /**
   * If set, only cards with this exact TITLE are eligible to be discarded (SEC_186 Garindan
   * "discard a card with that name"). Matched on title rather than cardId because separate
   * printings of a card share a name, and the printed wording is about the name.
   */
  discardTitle?: string;
  /**
   * If set, only cards sharing at least one of these aspects are eligible (LAW_217 Hold For
   * Questioning "discard a card ... that shares an aspect with that unit"). The aspects come
   * from the exhausted UNIT, not from the card doing the discarding.
   */
  discardAspects?: string[];
  /**
   * "You may discard a card from it" (ASH_220, SHD_184) — the peeking player picks a card OR
   * declines with an empty selection. Only meaningful together with mustDiscard.
   */
  optionalDiscard?: boolean;
  /** "If you do, they draw a card" — the peeked player draws after a card is actually discarded. */
  thenDrawForTarget?: boolean;
  /** TS26_80 Reveal Intentions: once this pick is made, each player draws a card (this player first). */
  thenBothDraw?: PlayerId;
  /** TS26_26 Mother Talzin: a discarded unit may be played by the peeker this phase, ignoring aspect penalties. */
  thenGrantUnitPlay?: string;
  continuation: PendingResolution | null;
}

// ---------------------------------------------------------------------------
// Engine context — passed in and out of processDispatch
// ---------------------------------------------------------------------------

export interface EngineContext {
  game: Game;
  pending: PendingResolution | null;
}
