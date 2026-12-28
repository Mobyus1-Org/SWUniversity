import type { GameState } from "@/lib/engine/game";
import type { PlayerId, Zones } from "@/lib/engine/core-models";

// ---------------------------------------------------------------------------
// Outbound: resolution requests
// ---------------------------------------------------------------------------

export interface NeedsTarget {
  type: "Target";
  /**
   * What the player is choosing this target FOR. Shown in place of the generic "Choose a target."
   * status line, so prompts whose consequence isn't obvious from the board (e.g. the uniqueness
   * rule asking which duplicate to defeat) can say so.
   */
  helperText?: string;
  fromZones?: Zones[];
  /**
   * For a "Hand" zone target: whose hand the indices index into. Effects like K-2SO's When
   * Defeated make the OPPONENT discard, so a client must not assume a hand target means the
   * local player's own hand — sending an index into the wrong hand is at best the wrong card
   * and at worst unresolvable.
   */
  handOwner?: PlayerId;
  fromPlayIds?: string[];
  fromIndices?: number[];
  /** Arbitrary string choices (e.g. card titles for "Name a card" prompts). */
  fromChoices?: string[];
  needsMultiple?: boolean;
  maxTargets?: number;
  /** The same target may be picked more than once (Calculated Lethality's tokens). */
  allowRepeats?: boolean;
  /** The player may pick nothing: an empty selection declines ("Choose nothing"). */
  optional?: boolean;
  /**
   * When `fromZones` includes "Base", restricts which players' bases are legal targets. An attack
   * sets this to the enemy only (a unit can't attack its own base); "a base" ability targets leave
   * it undefined, meaning either base is legal.
   */
  baseTargetPlayers?: PlayerId[];
}

export interface NeedsOption {
  type: "Option";
  /** eg. "Do you want to collect the Bounty from {{cardId}}?" */
  helperText: string;
  options: string[]; // eg. ["Yes", "No"] or ["deal_base_damage=3", "opponent_discards_from_hand=1"]
  /** Override display label for "Yes" option (dispatch value remains "Yes"). */
  yesLabel?: string;
  /** Override display label for "No" option (dispatch value remains "No"). */
  noLabel?: string;
  /**
   * Display labels parallel to `options` (dispatch values remain the `options` entries).
   * Used by "Choose one:" prompts, whose option ids are machine-readable, not player-facing.
   */
  optionLabels?: string[];
}

export interface NeedsPlayer {
  type: "Player";
  fromPlayers: PlayerId[];
}

export interface NeedsTrigger {
  type: "Trigger";
  fromCardIds: string[];
}

/** Plot window: player chooses which Plot card to play from resources, or passes. */
export interface NeedsPlot {
  type: "Plot";
  /** PlayIds of Plot-eligible resources the player may choose from. */
  fromPlayIds: string[];
}

/** Spread damage: player distributes totalDamage points across eligiblePlayIds simultaneously. */
export interface NeedsSpreadDamage {
  type: "SpreadDamage";
  totalDamage: number;
  /** true = "you may" — player can assign 0 OR all, never partial */
  optional: boolean;
  eligiblePlayIds: string[];
  /** Indirect damage / spread heal: base is also a valid target (use playId "playerN.base" in assignments) */
  includesBase?: boolean;
  /** Indirect damage: the player who assigns (may differ from the active player) */
  assigningPlayer?: PlayerId;
  /** "heal" = blue UI with +/- buttons and per-target heal caps; omit for standard damage */
  mode?: "heal";
}

/** Deck-search prompt: player picks from a revealed subset with a combined cost ceiling or number of choices. */
export interface NeedsDeckSearch {
  type: "DeckSearch";
  helperText: string;
  choices: Array<{ tempId: string; cardId: string; cost: number }>;
  /** "scry" = player chooses which cards go to top (in click order, first = topmost); unchosen go to bottom. "draw"/"play" = player picks cards to take. */
  action: "play" | "draw" | "scry" | "discard" | "resource";
  maxChoices?: number; // maximum number of cards the player can choose, regardless of cost
  maxCombinedCost?: number; // maximum total cost of chosen cards, regardless of number
  costModifier?: "free" | number; // applied to each chosen card, usually to make them free or reduce cost by a certain amount
  dontReveal?: boolean; // when true, chosen cards are not revealed to the opponent before being drawn/played
}

/** Hand-peek prompt: the active player sees the target hand and optionally discards a card. */
export interface NeedsPeekHand {
  type: "PeekHand";
  targetPlayer: PlayerId;
  mustDiscard: boolean;
  /** When true the discard is a "you may" — an empty selection declines it. */
  optionalDiscard?: boolean;
  /** "If you do, they draw a card" — surfaced so the prompt can state the cost of discarding. */
  thenDrawForTarget?: boolean;
  /** Indices of cards in the target hand that are eligible to be discarded. */
  eligibleIndices: number[];
}

/** Reveal-discard prompt: player chooses 0 or more of the revealed cards to discard; the rest return to top of deck. */
export interface NeedsRevealDiscard {
  type: "RevealDiscard";
  helperText: string;
  choices: Array<{ tempId: string; cardId: string }>;
}

export interface NeedsDontGetCocky {
  type: "DontGetCocky";
  targetPlayId: string;
  revealedCards: Array<{ tempId: string; cardId: string; cost: number }>;
  totalCost: number;
  canReveal: boolean;
}

/**
 * Look-only prompt: the player is shown some cards (e.g. an opponent's deck) and acknowledges with
 * "OK" (`choose-option`). Nothing is chosen.
 */
export interface NeedsViewCards {
  type: "ViewCards";
  helperText: string;
  cards: Array<{ cardId: string }>;
}

export type ResolutionRequest = (
  | NeedsTarget | NeedsOption | NeedsPlayer | NeedsTrigger | NeedsPlot | NeedsSpreadDamage
  | NeedsDeckSearch | NeedsPeekHand | NeedsRevealDiscard | NeedsDontGetCocky | NeedsViewCards
) & {
  /** Who must answer. The engine refuses an answer from anyone else. */
  player?: PlayerId;
};

// ---------------------------------------------------------------------------
// Inbound: dispatch types and data payloads
// ---------------------------------------------------------------------------

export type DispatchType =
  | "play-card"
  | "play-smuggle"
  | "initiate-attack"
  | "use-ability"
  | "pass-action"
  | "claim-initiative"
  | "choose-target"
  | "choose-option"
  | "choose-player"
  | "choose-trigger"
  | "regroup-resource"
  | "pass-resource";

export type PlayCardSourceZone = "Hand" | "Deck" | "Discard";

export interface PlayCardDispatchData {
  cardId: string;
  fromZone: PlayCardSourceZone;
  /** With fromZone "Discard": which copy in the pile. */
  playId?: string;
}

export interface PlaySmuggleDispatchData {
  playId: string;
}

export interface InitiateAttackDispatchData {
  playId: string;
}

export interface UseAbilityDispatchData {
  cardId: string;
  playId?: string;
  epicAction?: boolean;
  deployLeader?: boolean;
}

export interface ChooseTargetDispatchData {
  targetZones?: Zones[];
  targetPlayers?: PlayerId[];
  targetIndices?: number[];
  targetPlayIds?: string[];
  /** For spread-damage resolutions: how much damage to assign to each unit. */
  spreadDamageAssignments?: { playId: string; damage: number }[];
}

export interface ChooseOptionDispatchData {
  option: string;
}

export interface ChoosePlayerDispatchData {
  playerId: PlayerId;
}

export interface ChooseTriggerDispatchData {
  cardId: string;
}

export interface RegroupResourceDispatchData {
  handIndex: number;
}

export type DispatchData =
  | Record<string, never>
  | PlayCardDispatchData
  | PlaySmuggleDispatchData
  | InitiateAttackDispatchData
  | UseAbilityDispatchData
  | ChooseTargetDispatchData
  | ChooseOptionDispatchData
  | ChoosePlayerDispatchData
  | ChooseTriggerDispatchData
  | RegroupResourceDispatchData;

// ---------------------------------------------------------------------------
// Outbound: what a player may do
// ---------------------------------------------------------------------------

export type LegalMoveZone = "hand" | "discard" | "resource" | "unit" | "leader" | "base" | "baseUpgrade" | "turn";

/** One thing a player may do right now. Send `dispatchType` and `dispatchData` back to do it. */
export interface LegalMove {
  player: PlayerId;
  dispatchType: DispatchType;
  dispatchData: DispatchData;
  source: { zone: LegalMoveZone; playId?: string; cardId?: string };
  label: string;
  /** Discard and Smuggle plays: what it costs, for showing on the card. */
  cost?: number;
}

// ---------------------------------------------------------------------------
// Inbound: dispatch envelope
// ---------------------------------------------------------------------------

export interface GameDispatch {
  dispatchId: string;
  dispatchType: DispatchType;
  dispatchData: DispatchData;
  fromPlayer: PlayerId;
  fromPlayId?: string;
}

export interface GameMessage {
  /** Unused now, reserved for future multiplayer lobby support. */
  gameId: string;
  dispatch: GameDispatch;
}

// ---------------------------------------------------------------------------
// Outbound: response envelope
// ---------------------------------------------------------------------------

export interface DispatchResponse {
  dispatchResponseId: string;
  newGameState?: GameState;
  resolutionNeeded?: ResolutionRequest;
  invalidAction?: boolean;
  invalidReason?: string;
  sentinelPlayIds?: string[];
  /** Units whose abilities are blanked — the UI marks these with an "X". */
  silencedPlayIds?: string[];
  unitBuffs?: Record<string, { power: number; hp: number }>;
  /** What the player to act may do. Absent while a prompt is open (see resolutionNeeded). */
  legalMoves?: LegalMove[];
}
