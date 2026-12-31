import { NameBlanked, LiveBaseUpgrades, TitleBlanked, UpgradeBlanked } from "@/server/engine/named-cards";
import { CardArena, CardAspects, CardCost, CardHp, CardIsUnique, CardPower, CardSubtitle, CardText, CardTitle, CardTraits, CardType, CardType2, GetAllCardIds } from "@/server/engine/card-db/generated";
import { LeaderBackSideOf, LeaderFrontAspectsOf, LeaderUnitSideOf } from "@/server/engine/card-db/double-sided-leaders";
import { SupportGrantedCardId } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { Card, CardInPlay, CardTypes, CurrentEffect, EffectDuration, HP_MOD, Leader, PHASE_STAT_MOD, POWER_MOD, PlayerId, Resource, Unit as UnitInterface } from "@/lib/engine/core-models";
import { Game, GameState, PlayerState } from "@/lib/engine/game";
import { Unit } from "@/server/engine/unit";
import { SmuggleCost } from "@/server/engine/card-db/keyword-dictionaries.ts/smuggle";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";
import { DistinctKeywordCount } from "@/server/engine/card-db/keyword-dictionaries.ts/all-keywords";
import { CountBounties } from "@/server/engine/card-db/keyword-dictionaries.ts/bounty";
import { GiveTokenUpgrade } from "@/server/engine/token-helpers";
import { AbilityOptionPending, AbilityTargetPending, ChooseOnePending, DeckSearchPending, HandToDeckPending, PendingResolution, ReturnFromDiscardPending } from "@/server/engine/pending-resolution";
import { UpgradeEligibleTargets, IsTokenUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { UpgradeGrantsHostAction } from "@/server/engine/actions/action-ability";

let activeGame: Game | null = null;

export function SetGame(game: Game | null): void {
  activeGame = game;
}

export function GetGame(): Game | null {
  return activeGame;
}

/**
 * Runs `fn` with `state` as the ambient game. The engine's helpers
 * (TraitContains → LeaderShowsUnitSide, UnitArenaOf, …) read the game through GetGame(); the server
 * always has one, the browser never does. A pure view-model query the page runs at render time
 * (CardIsPlayable, …) wraps itself in this so it works in both. An ambient game already holding
 * `state` is left as it is; any other is set aside and put back afterwards.
 */
export function WithAmbientGame<T>(state: GameState, fn: () => T): T {
  // A different game left set (the puzzle CPU leaves its last one) would answer for the wrong board.
  if (activeGame?.currentGameState === state) return fn();
  const previous = activeGame;
  activeGame = { id: "", currentGameState: state, gameStateHistory: [], gameLog: [] };
  try {
    return fn();
  } finally {
    activeGame = previous;
  }
}

export function GetGameState(): GameState {
  const g = GetGame();
  if (!g) throw new Error("Game not found");
  return g.currentGameState;
}

export function WriteGameLog(message: string): void {
  activeGame?.gameLog.push(message);
}

export function GetCardInPlay(playId: string, player?: PlayerId): CardInPlay | null {
  const game = GetGame();
  if (!game) {
    return null;
  }

  if (player) {
    const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
    const allCardsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena, ...playerObj.resources, ...playerObj.discard];

    return allCardsInPlay.find(card => card.playId === playId) || null;
  }

  const allCardsInPlay = [
    ...game.currentGameState.player1.spaceArena,
    ...game.currentGameState.player1.groundArena,
    ...game.currentGameState.player1.resources,
    ...game.currentGameState.player1.discard,
    ...game.currentGameState.player2.spaceArena,
    ...game.currentGameState.player2.groundArena,
    ...game.currentGameState.player2.resources,
    ...game.currentGameState.player2.discard,
  ];

  return allCardsInPlay.find((card) => card.playId === playId) || null;
}

/**
 * The Credit tokens `player` can actually SPEND. LAW_117 Conveyex Security Captain — "Enemy Credit tokens
 * lose all abilities": a Credit's only ability is "defeat this to pay 1 resource less", so while the
 * opponent controls a live Captain none of the player's Credits can be used to pay (they can still be
 * defeated by other effects, e.g. Taramyn or Arvel).
 */
export function UsableCreditTokens(gs: GameState, player: PlayerId): number {
  const held = (player === 1 ? gs.player1 : gs.player2).supplemental.creditTokens ?? 0;
  if (held === 0 || TitleBlanked(gs, "Credit", player)) return 0;
  const foe = player === 1 ? gs.player2 : gs.player1;
  const silenced = [...foe.groundArena, ...foe.spaceArena]
    .some(u => u.cardId === "LAW_117" && !Unit.FromInterface(u).LostAbilities());
  return silenced ? 0 : held;
}

export function PlayerControlsCardWithTitle(player: PlayerId, title: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const leader = player === 1 ? game.currentGameState.player1.leader : game.currentGameState.player2.leader;
  const units = player === 1 ? [...game.currentGameState.player1.spaceArena, ...game.currentGameState.player1.groundArena] : [...game.currentGameState.player2.spaceArena, ...game.currentGameState.player2.groundArena];
  const upgrades = units.flatMap(unit => unit.upgrades || []);

  // The leader zone counts only while undeployed — a deployed leader is one of `units`, under the
  // name its unit side shows (HMW_004 is The Death Star once deployed).
  return (!leader.deployed && LeaderSideTitle(leader.cardId, !!leader.flipped) === title) ||
    units.some(u => UnitTitle(u) === title) ||
    upgrades.some(u => CardTitle(u.cardId) === title);
}

export function PlayerControlsCardWithTrait(player: PlayerId, trait: string, another: boolean = false, playId?: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const leader = player === 1 ? game.currentGameState.player1.leader : game.currentGameState.player2.leader;
  const units = player === 1 ? [...game.currentGameState.player1.spaceArena, ...game.currentGameState.player1.groundArena] : [...game.currentGameState.player2.spaceArena, ...game.currentGameState.player2.groundArena];
  const upgrades = units.flatMap(unit => unit.upgrades || []);

  if (another && playId) {
    if (units.some(u => TraitContains(u.cardId, trait, player, u.playId) && u.playId !== playId)) {
      return true;
    }

    if (upgrades.some(u => TraitContains(u.cardId, trait, player, u.playId) && u.playId !== playId)) {
      return true;
    }

    return TraitContains(leader.cardId, trait, player);
  }

  // The leader's CURRENT face: its front in the leader zone, or its unit side once deployed.
  return TraitContains(leader.cardId, trait, player) ||
    units.some(u => TraitContains(u.cardId, trait, player, u.playId)) ||
    upgrades.some(u => TraitContains(u.cardId, trait, player, u.playId));
}

export function GetUnitInPlay(playId: string, player?: PlayerId): Unit | null {
  const cardInPlay = GetCardInPlay(playId, player);
  if (!cardInPlay) {
    return null;
  }

  return Unit.FromInterface(cardInPlay as Unit);
}

export function GetUnitsForPlayer(player: PlayerId, readyOnly: boolean = false): Unit[] {
  const game = GetGame();
  if (!game) {
    return [];
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  let units = [...playerObj.spaceArena, ...playerObj.groundArena] as Unit[];
  if (readyOnly) {
    units = units.filter(unit => unit.ready);
  }
  return units;
}

/**
 * Every captured card currently held by any unit in play, on either side (CR 8.33 — captives sit
 * facedown under their captor). Used by cards that can rescue a captured card (e.g. L3-37 SHD_197).
 */
export function AllCaptives(): { playId: string; cardId: string; owner: PlayerId }[] {
  const game = GetGame();
  if (!game) return [];
  const out: { playId: string; cardId: string; owner: PlayerId }[] = [];
  for (const pState of [game.currentGameState.player1, game.currentGameState.player2]) {
    // The base is a captor in its own right (SEC_195 Arrest), so its captives count too.
    for (const captive of pState.base.captives ?? []) {
      out.push({ playId: captive.playId, cardId: captive.cardId, owner: captive.owner });
    }
    for (const u of [...pState.groundArena, ...pState.spaceArena]) {
      for (const captive of u.captives ?? []) {
        out.push({ playId: captive.playId, cardId: captive.cardId, owner: captive.owner });
      }
    }
  }
  return out;
}

export function PlayerHasUnitInPlay(player: PlayerId, cardId: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const allUnitsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena];

  return allUnitsInPlay.some(card => card.cardId === cardId);
}

/** The units `player` controls that have `trait` — "a friendly Creature unit" (HMW_012 Poggle). */
export function FriendlyUnitsWithTrait(player: PlayerId, trait: string) {
  return GetUnitsForPlayer(player).filter(u => TraitContains(u.cardId, trait, player, u.playId));
}

export function PlayerHasUnitWithTraitInPlay(player: PlayerId, trait: string,
    another: boolean = false, playId?: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const allUnitsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena];

  if (another && playId) {
    return allUnitsInPlay.some(unit => unit.playId !== playId && TraitContains(unit.cardId, trait, unit.controller, unit.playId));
  }

  return allUnitsInPlay.some(unit => TraitContains(unit.cardId, trait, unit.controller, unit.playId));
}

export function PlayerHasUnitWithAspectInPlay(player: PlayerId, aspect: string,
    another: boolean = false, playId?: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const allUnitsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena];

  if (another && playId) {
    return allUnitsInPlay.some(unit => unit.playId !== playId && CardAspects(unit.cardId)?.includes(aspect));
  }

  return allUnitsInPlay.some(unit => CardAspects(unit.cardId)?.includes(aspect));
}

export function PlayerHasUnitInPlayWithMinimumPower(player: PlayerId, minimumPower: number): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const allUnitsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena];

  return allUnitsInPlay.some(unit => Unit.FromInterface(unit).CurrentPower() >= minimumPower);
}

export function PlayerHasTokenUnitInPlay(player: PlayerId): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const allUnitsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena];

  return allUnitsInPlay.some(unit => Unit.FromInterface(unit).IsTokenUnit());
}

export function PlayerHasUnitsInHand(player: PlayerId, filters?: {
  trait?: string;
  aspect?: string;
  maxCost?: number;
  /** PRINTED power, as the card reads in hand (HMW_018 The Warrior: "3 or less power"). */
  maxPower?: number;
}): boolean {
  const hand = GetHand(player);

  return hand.some(card => {
    // Every caller is a "play a UNIT from your hand" ability. Without this the check passed on
    // any card at all, so an ability could be offered with a hand of only events — and then eat
    // its cost with nothing legal to play.
    if (CardType(card.cardId) !== "Unit") {
      return false;
    }

    if (filters?.trait && !TraitContains(card.cardId, filters.trait, player)) {
      return false;
    }

    if (filters?.aspect && !CardAspects(card.cardId).includes(filters.aspect)) {
      return false;
    }

    if (filters?.maxCost && CardCost(card.cardId) > filters.maxCost) {
      return false;
    }

    // `!== undefined` rather than truthy: a maxPower of 0 is a real limit, and a 0-power unit
    // reads as an absent entry in the power map.
    if (filters?.maxPower !== undefined && (CardPower(card.cardId) ?? 0) > filters.maxPower) {
      return false;
    }

    return true;
  });
}

export function PlayerHasCardsToSmuggle(player: PlayerId): boolean {
  const resources = GetResources(player);

  return resources.some(r => {
    const smuggleCost = SmuggleCost(r.cardId);

    return smuggleCost > 0;
  })
}

export function UnitIsInPlay(cardId: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const allUnitsInPlay = [
    ...game.currentGameState.player1.spaceArena,
    ...game.currentGameState.player1.groundArena,
    ...game.currentGameState.player2.spaceArena,
    ...game.currentGameState.player2.groundArena,
  ];

  return allUnitsInPlay.some(unit => unit.cardId === cardId);
}

export function NumberOfUnitsInArena(player: PlayerId, arena: "Space" | "Ground"): number {
  const game = GetGame();
  if (!game) {
    return 0;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const arenaUnits = arena === "Space" ? playerObj.spaceArena : playerObj.groundArena;

  return arenaUnits.length;
}

export function GetPlayIdForUniqueUnitInPlay(cardId: string, player: PlayerId): string {
  if (CardIsUnique(cardId)) {
    const game = GetGame();
    if (!game) {
      return "0";
    }

    const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
    const allUnitsInPlay = [...playerObj.spaceArena, ...playerObj.groundArena];

    // Every caller is asking for the unit's ability, so a copy that lost its abilities doesn't count.
    const unitInPlay = allUnitsInPlay.find(unit => unit.cardId === cardId && !Unit.FromInterface(unit).LostAbilities());
    return unitInPlay ? unitInPlay.playId : "0";
  }

  return "0";
}

export function GetCurrentEffects(): CurrentEffect[] {
  const game = GetGame();
  if (!game) {
    return [];
  }

  return game.currentGameState.currentEffects;
}

export function GetCurrentEffectsForPlayer(player: PlayerId): CurrentEffect[] {
  const game = GetGame();
  if (!game) {
    return [];
  }

  // JTL_047 Admiral Yularen — his chosen keyword lasts only while he is in play (value = his playId).
  return game.currentGameState.currentEffects.filter(effect => effect.affectedPlayer === player
    && (!effect.cardId.startsWith("JTL_047_") || effect.value === undefined || game.currentGameState.player1.groundArena
      .concat(game.currentGameState.player2.groundArena).some(u => u.playId === String(effect.value))));
}

export function SearchCurrentEffects(cardId: string, player?: PlayerId): CurrentEffect[] {
  const game = GetGame();
  if (!game) {
    return [];
  }

  return game.currentGameState.currentEffects.filter(effect => effect.cardId === cardId && (!player || effect.affectedPlayer === player));
}

export function CardIsBase(cardId: string): boolean {
  return CardType(cardId) === "Base";
}

export function CardIsLeader(cardId: string): boolean {
  return CardType(cardId) === "Leader";
}

/**
 * Whether a unit IN PLAY is a leader unit. This is the question every "leader unit" / "non-leader
 * unit" ability asks, and it is NOT the same as `CardIsLeader`:
 *
 *   CR 3.4.7 — "Some abilities make non-leader units leader units. This means the unit is
 *   considered a leader unit for all abilities that refer to 'leader' or 'non-leader' units […]"
 *
 * The ability in question is a leader deploying as a Pilot upgrade: the Vehicle carrying it is an
 * ordinary unit card but a LEADER UNIT, so "take control of a non-leader unit" and friends must
 * leave it alone. `CardIsLeader` answers a different question — "is this CARD a leader card" —
 * which is the right one for an upgrade's own identity, for a card outside play, and for where a
 * defeated card goes (3.4.7 also says such a host still discards, because the host is not a
 * leader card). An ability whose text says plain "unit" asks neither (see JTL_232).
 */
export function IsLeaderUnit(unit: UnitInterface): boolean {
  return Unit.FromInterface(unit).IsLeader();
}

/**
 * A double-sided leader flips between two LEADER faces instead of deploying into a unit
 * (TWI_017 Chancellor Palpatine // Darth Sidious). Detected from the data — `cardType2` is
 * "Leader" rather than "Unit" — so a future one needs no code change here.
 */
export function LeaderIsDoubleSided(cardId: string): boolean {
  return CardIsLeader(cardId) && CardType2(cardId) === "Leader";
}

/** False for a leader that has no unit side and therefore can never be deployed. */
export function LeaderHasUnitSide(cardId: string): boolean {
  return !LeaderIsDoubleSided(cardId);
}

/**
 * The title/traits of the face a leader is currently showing.
 *
 * A flipped double-sided leader is a different character with different traits — Darth Sidious is
 * Force/Separatist/Sith where Chancellor Palpatine is Republic/Official — but the generated
 * dictionaries only carry the front side, because the upstream card API has no second-side title
 * or traits at all. The back face comes from the hand-maintained double-sided-leaders module.
 */
export function LeaderSideTitle(cardId: string, flipped: boolean): string {
  const back = flipped ? LeaderBackSideOf(cardId) : null;
  return back?.title ?? CardTitle(cardId);
}

/**
 * HMW_053 Fett's Firespray — "Friendly units can attack bases while using Ambush." Ambush normally
 * restricts the immediate attack to an enemy UNIT; this reopens bases for that player's units.
 */
export function AmbushMayAttackBases(player: PlayerId): boolean {
  return GetUnitsForPlayer(player).some(
    u => u.cardId === "HMW_053" && !Unit.FromInterface(u).LostAbilities(),
  );
}

export function LeaderSideTraits(cardId: string, flipped: boolean): string[] {
  const back = flipped ? LeaderBackSideOf(cardId) : null;
  return back?.traits ?? CardTraits(cardId);
}

/** A base's HP (its printed HP; 30 when the data has none). */
export function BaseMaxHp(base: { cardId: string }): number {
  return CardHp(base.cardId) || 30;
}

/** HP left on a base: its HP minus the damage on it, never below 0. */
export function BaseRemainingHp(base: { cardId: string; damage: number }): number {
  return Math.max(0, BaseMaxHp(base) - base.damage);
}

/**
 * Whether a leader whose unit side is a different card (LeaderUnitSideOf — HMW_004 deploys as The
 * Death Star) is currently on the table as that unit. With a player, that player's leader is asked;
 * without one, a unit with this cardId in either arena answers it — a leader card only ever becomes
 * a unit by deploying.
 */
export function LeaderShowsUnitSide(cardId: string, player?: PlayerId): boolean {
  if (!CardIsLeader(cardId) || !LeaderUnitSideOf(cardId)) return false;
  if (player !== undefined) {
    const leader = GetLeaderForPlayer(player);
    if (leader.cardId === cardId) return leader.deployed;
  }
  return AllUnits().some(u => u.cardId === cardId);
}

/**
 * The printed title / subtitle / traits of a unit IN PLAY, as that card is showing: a deployed
 * leader whose unit side is a different card answers with that side (The Death Star, not Grand
 * Moff Tarkin). Use these for in-play units instead of CardTitle / CardTraits.
 */
export function UnitTitle(unit: { cardId: string }): string {
  return (CardIsLeader(unit.cardId) ? LeaderUnitSideOf(unit.cardId)?.title : undefined) ?? CardTitle(unit.cardId);
}

export function UnitSubtitle(unit: { cardId: string }): string {
  return (CardIsLeader(unit.cardId) ? LeaderUnitSideOf(unit.cardId)?.subtitle : undefined) ?? CardSubtitle(unit.cardId);
}

export function UnitTraits(unit: { cardId: string }): string[] {
  return (CardIsLeader(unit.cardId) ? LeaderUnitSideOf(unit.cardId)?.traits : undefined) ?? CardTraits(unit.cardId);
}

/**
 * HMW_098 Resonate — "a friendly non-leader unit shares a Trait with a friendly leader."
 *
 * The leader is read as whatever it is right now: its leader face while undeployed (a flipped
 * double-sided leader shows its back), or its unit side once deployed. The unit side must be
 * non-leader, so a leader unit (or a pilot-leader's host) never matches itself; its traits are read
 * live so a granted or suppressed trait counts.
 */
export function FriendlyNonLeaderSharesTraitWithLeader(player: PlayerId): boolean {
  const game = GetGame();
  if (!game) return false;
  const leader = GetLeaderForPlayer(player);
  const leaderTraits = leader.deployed
    ? UnitTraits(leader)
    : LeaderSideTraits(leader.cardId, leader.flipped === true);
  if (leaderTraits.length === 0) return false;
  return GetUnitsForPlayer(player)
    .filter(u => !IsLeaderUnit(u))
    .some(u => leaderTraits.some(t => TraitContains(u.cardId, t, player, u.playId)));
}

/**
 * The aspect icons the face a leader is currently showing provides.
 *
 * For every ordinary leader this is just its printed aspects. A double-sided leader's generated
 * entry is the UNION of both faces (TWI_017: Cunning/Villainy/Heroism), so reading it directly
 * would have Chancellor Palpatine covering Villainy and Darth Sidious covering Heroism — no card
 * would ever pay an aspect penalty. Each face contributes only its own two icons.
 */
export function LeaderSideAspects(cardId: string, flipped: boolean): string[] {
  const side = flipped ? LeaderBackSideOf(cardId)?.aspects : LeaderFrontAspectsOf(cardId);
  return side ?? CardAspects(cardId);
}

/**
 * "If a friendly <Aspect> unit was defeated this phase" (TWI_017 front). The sibling of
 * UnitWasDefeatedThisPhase, which matches on TRAIT — these two conditions read alike on the
 * cards but are different card properties, and using the wrong one silently never matches.
 */
export function UnitWithAspectWasDefeatedThisPhase(player: PlayerId, aspect: string): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.roundState.cardsLeftPlayThisPhase.some(
    left => left.fromPlayer === player
      && (left.reason === "defeated" || left.reason === "token-defeated")
      && CardAspects(left.cardId).includes(aspect),
  );
}

/** "If you played a <Aspect> card this phase" (TWI_017 back). Aspect, not trait — see above. */
export function CardWithAspectWasPlayedThisPhase(player: PlayerId, aspect: string): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.roundState.cardsPlayedThisPhase.some(
    played => played.fromPlayer === player && CardAspects(played.cardId).includes(aspect),
  );
}

/**
 * How many leader units `player` controls — the scaling term shared by all four TS26 bases
 * ("For each friendly leader unit, …").
 *
 * A leader UNIT is a Leader-typed card actually sitting in an arena, so an undeployed leader
 * counts for nothing, and a leader unit whose control you have seized counts for you (the
 * arenas are keyed by controller, not owner).
 */
/**
 * The leader UNITS `player` controls.
 *
 * Two shapes count, and missing the second is an easy bug: a leader deployed normally IS the
 * unit (its cardId is the Leader card), but a leader deployed as a PILOT is an upgrade — the
 * unit it rides becomes the leader unit, and that host keeps its own card's aspects and traits.
 */
export function FriendlyLeaderUnits(player: PlayerId): Unit[] {
  return GetUnitsForPlayer(player).filter(
    u => CardIsLeader(u.cardId) || u.upgrades.some(up => CardIsLeader(up.cardId)),
  );
}

export function FriendlyLeaderUnitCount(player: PlayerId): number {
  return FriendlyLeaderUnits(player).length;
}

export function GetLeaderForPlayer(player: PlayerId): Leader {
  const game = GetGame();
  if (!game) {
    throw new Error("Game not found");
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  return playerObj.leader;
}

/** Prefix of the currentEffect that records HMW_108's named trait; the trait follows the `|`. */
export const TRAIT_SUPPRESSED = "HMW_108_trait";

/**
 * HMW_108 The First Legion — "Name a trait. Enemy cards, including those not in play, lose that
 * trait for this phase."
 *
 * The effect is recorded against the player whose cards lose the trait, NOT against The First
 * Legion, which is what makes it outlive the unit: "for this phase" keeps the trait gone even if
 * the Legion is defeated by the very attack that named it. The phase duration expires it.
 *
 * Owner-aware on purpose. A unit in an arena could carry a per-unit effect, but a card in hand, in
 * the deck, in the discard pile or in the resource row cannot — so the question has to be asked of
 * whoever holds the card, which is the one thing every zone has in common.
 */
export function TraitSuppressedFor(player: PlayerId, trait: string): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.currentEffects.some(
    e => e.affectedPlayer === player && e.cardId === `${TRAIT_SUPPRESSED}|${trait}`,
  );
}

/** Records the suppression for `trait` on every card `player` holds, for the rest of the phase. */
export function SuppressTraitForPlayer(
  gs: GameState,
  player: PlayerId,
  trait: string,
  gameLog: string[],
  sourceCardId: string,
): void {
  if (gs.currentEffects.some(
    e => e.affectedPlayer === player && e.cardId === `${TRAIT_SUPPRESSED}|${trait}`)) return;
  gs.currentEffects.push({
    cardId: `${TRAIT_SUPPRESSED}|${trait}`,
    duration: "Phase",
    affectedPlayer: player,
  });
  gameLog.push(`${CardTitle(sourceCardId)}: named ${trait} — Player ${player}'s cards lose that trait this phase.`);
}

/**
 * LOF_006 Supreme Leader Snoke (both sides) — "the unit with the most power among friendly Villainy
 * units". Every unit tied for the most; the caller gives the token outright to a lone leader and
 * asks the player to break a tie.
 */
export function MostPowerfulFriendlyVillainyUnits(player: PlayerId): UnitInterface[] {
  const villains = GetUnitsForPlayer(player).filter(u => CardAspects(u.cardId).includes("Villainy"));
  if (villains.length === 0) return [];
  const most = Math.max(...villains.map(u => Unit.FromInterface(u).CurrentPower()));
  return villains.filter(u => Unit.FromInterface(u).CurrentPower() === most);
}

/**
 * JTL_007 Admiral Holdo — "a Resistance unit or a unit with a Resistance upgrade on it": the unit's
 * own trait, or a Resistance card (a Pilot, usually) attached to it.
 */
export function IsResistanceOrResistanceUpgraded(u: UnitInterface): boolean {
  return TraitContains(u.cardId, "Resistance", u.controller, u.playId)
    || u.upgrades.some(x => TraitContains(x.cardId, "Resistance", u.controller, x.playId));
}

/**
 * "While you control an Endor base" / "If an opponent controls a Naboo base": a player's base is a
 * card with traits like any other, so this is the one place that asks. `player` is the base's
 * CONTROLLER — pass the opponent for "an opponent controls …".
 */
export function BaseHasTrait(player: PlayerId, trait: string): boolean {
  const game = GetGame();
  if (!game) return false;
  return TraitContains(GetPlayer(game.currentGameState, player).base.cardId, trait, player);
}

export function TraitContains(cardId: string, trait: string, player?: PlayerId, playId?: string): boolean {
  // HMW_108 The First Legion. Checked before anything else: a trait the holder has lost is gone
  // however the card would otherwise have had it — printed, granted by an upgrade, or read off a
  // leader's unit side.
  if (player !== undefined && TraitSuppressedFor(player, trait)) return false;

  // LAW_212 Malakili — "Each friendly Creature unit and each Creature unit you own that isn't in play
  // gains the Underworld trait."
  if (trait === "Underworld" && player !== undefined && GetGame() && CardType(cardId) === "Unit"
      && CardTraits(cardId).includes("Creature")
      && GetUnitsForPlayer(player).some(u => u.cardId === "LAW_212" && !Unit.FromInterface(u).LostAbilities())) {
    return true;
  }

  // HMW_134 Zam Wesell — "This unit gains each friendly leader's traits EXCEPT Force, even while
  // she's NOT IN PLAY." Granted rather than printed, and granted in every zone, so it is answered
  // from her owner's leader rather than from a unit in an arena — the same reason the suppression
  // above is owner-keyed. Force is excluded however the leader comes by it.
  if (cardId === "HMW_134" && player !== undefined && trait !== "Force" && GetGame()) {
    const zamLeader = GetLeaderForPlayer(player);
    if (!LeaderAbilitiesIgnored()
      && LeaderSideTraits(zamLeader.cardId, zamLeader.flipped === true).includes(trait)) {
      return true;
    }
  }

  const isBase = CardIsBase(cardId);
  // Null-safe: the puzzle solver prices cards with no active game, and every caller that passes a
  // player would otherwise throw here rather than fall back to the card's printed traits.
  const leaderOf = player !== undefined && GetGame() ? GetLeaderForPlayer(player) : null;
  const isLeaderSide = CardIsLeader(cardId) && player && leaderOf && !leaderOf.deployed;

  // A flipped double-sided leader is a different character with different traits: Darth Sidious
  // is Force/Separatist/Sith where Chancellor Palpatine is Republic/Official. The generated
  // dictionary only holds the front side, so the back face is answered from its own data and
  // must NOT fall through to the front-side lookup below.
  if (player !== undefined && LeaderIsDoubleSided(cardId) && leaderOf?.flipped) {
    return LeaderSideTraits(cardId, true).includes(trait);
  }
  if (playId && !isLeaderSide && !isBase) {
    const unit = GetUnitInPlay(playId, player);
    const upgrades = unit?.upgrades || [];
    for(const u of upgrades) {
      switch (u.cardId) {
        case "SHD_069"://Foundling
          if(trait === "Mandalorian") return true;
          break;
        case "SEC_156"://Nemik's Manifesto
        case "LAW_150"://Fulcrum
          if(trait === "Rebel") return true;
          break;
        case "LAW_111"://Leia's Disguise
          if(trait === "Underworld") return true;
          break;
        case "LOF_052"://Jedi Trials
          if(trait === "Jedi" && (upgrades.length || 0) >= 4) return true;
          break;
        case "LOF_054"://Exiled From The Force
          if(trait === "Force") return false;
          break;
        case "TS26_37"://Abandoned the Order
          if(trait === "Jedi") return false;
          break;
        default: break;
      }
    }

    if (unit?.isClone && trait === "Clone") return true;
  }

  if(trait == "Force" && SearchCurrentEffects("LOF_033", player).length > 0) { //Nameless Terror
     WriteGameLog("Nameless Terror prevented Force Trait");
     return false;
  }

  if (player) {
    if(PlayerHasUnitInPlay(player, "LOF_073") && //Mythosaur - Folklore Awakend
        CardIsLeader(cardId) && trait === "Mandalorian") {
      return true;
    }
  }

  // A deployed leader whose unit side is a different card has THAT card's traits (The Death Star is
  // a Vehicle, not an Official) — replacing the front's.
  if (!isLeaderSide && LeaderShowsUnitSide(cardId, player)) {
    return LeaderUnitSideOf(cardId)!.traits.includes(trait);
  }
  return CardTraits(cardId).includes(trait) ?? false;
}

export function IsCoordinateActive(player: PlayerId): boolean {
  return GetUnitsForPlayer(player).length >= 3;
}

export function InitiativePlayer(): PlayerId | null {
  const game = GetGame();
  if (!game) {
    return null;
  }

  return game.currentGameState.initiativePlayer;
}

let checkingLeaderSilence = false;

export function LeaderAbilitiesIgnored(): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  // TWI_255 Brain Invaders — only a copy that still has its own abilities. The guard stops the check
  // below (which can ask this again) from recursing.
  if (checkingLeaderSilence) return false;
  checkingLeaderSilence = true;
  try {
    return [game.currentGameState.player1, game.currentGameState.player2]
      .flatMap(p => p.groundArena.concat(p.spaceArena))
      .some(u => u.cardId === "TWI_255" && !Unit.FromInterface(u).LostAbilities());
  } finally {
    checkingLeaderSilence = false;
  }
}

export function GetResources(player: PlayerId, availableOnly = false): CardInPlay[] {
  const game = GetGame();
  if (!game) {
    return [];
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  return availableOnly ? playerObj.resources.filter(resource => resource.ready) : playerObj.resources;
}

/**
 * "Defeat a friendly resource" — removes the resource from the resource row and puts the card
 * in its owner's discard pile. Returns false when the playId isn't one of the player's
 * resources. Ready or exhausted, either can be defeated.
 */
export function DefeatResource(
  gs: GameState,
  player: PlayerId,
  resourcePlayId: string,
  gameLog: string[],
  fromCardId?: string,
): boolean {
  const playerObj = player === 1 ? gs.player1 : gs.player2;
  const index = playerObj.resources.findIndex(r => r.playId === resourcePlayId);
  if (index === -1) return false;

  const [defeated] = playerObj.resources.splice(index, 1);
  const owner = defeated.owner ?? player;
  const ownerObj = owner === 1 ? gs.player1 : gs.player2;
  ownerObj.discard.push({
    ...defeated,
    controller: owner,
    turnDiscarded: gs.currentRound,
    discardEffect: "",
  });

  const prefix = fromCardId ? `${CardTitle(fromCardId)}: ` : "";
  gameLog.push(`${prefix}Player ${player} defeated a resource (${CardTitle(defeated.cardId)}).`);
  return true;
}

/** Damage currently on the given player's base. */
export function GetBaseDamage(player: PlayerId): number {
  const game = GetGame();
  if (!game) return 0;
  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  return playerObj.base.damage;
}

export function HasTheForce(player: PlayerId) {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;

  return playerObj.supplemental.forceToken === true;
}

/**
 * "The Force is with you" — create the player's Force token in their base zone.
 * Idempotent: if the player already controls their Force token, the instruction is
 * ignored (CR 37.1). Passive/repeatable — callers may invoke it every time it triggers.
 */
/** "If you created a token this phase" (LAW_016 The Client): units, upgrades, Credits and the Force. */
export const TOKEN_CREATED_THIS_PHASE = "TOKEN_CREATED_THIS_PHASE";
export function MarkTokenCreated(gs: GameState, player: PlayerId): void {
  if (!gs.currentEffects.some(e => e.cardId === TOKEN_CREATED_THIS_PHASE && e.affectedPlayer === player)) {
    gs.currentEffects.push({ cardId: TOKEN_CREATED_THIS_PHASE, duration: "Phase", affectedPlayer: player });
  }
}

/** "If a friendly upgrade was defeated this phase" (ASH_039 Baylan Skoll). */
export const UPGRADE_DEFEATED_THIS_PHASE = "UPGRADE_DEFEATED_THIS_PHASE";
export function MarkUpgradeDefeated(gs: GameState, player: PlayerId): void {
  if (!gs.currentEffects.some(e => e.cardId === UPGRADE_DEFEATED_THIS_PHASE && e.affectedPlayer === player)) {
    gs.currentEffects.push({ cardId: UPGRADE_DEFEATED_THIS_PHASE, duration: "Phase", affectedPlayer: player });
  }
}

export function CreateForceToken(player: PlayerId, gameLog: string[], fromCardId?: string): void {
  const game = GetGame();
  if (!game) return;

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  if (playerObj.supplemental.forceToken === true) return; // already controls it — ignore

  playerObj.supplemental.forceToken = true;
  MarkTokenCreated(game.currentGameState, player);
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: Player ${player} created their Force token.`);
  } else {
    gameLog.push(`Player ${player} created their Force token.`);
  }
}

/**
 * "Use the Force" — the player may defeat their Force token (CR 37.4). Returns true if
 * the token was used (so callers can gate an "If you do…" effect), false if the player
 * did not control their Force token.
 */
export function UseTheForce(player: PlayerId, gameLog: string[], fromCardId?: string): boolean {
  const game = GetGame();
  if (!game) return false;

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  if (playerObj.supplemental.forceToken !== true) return false;

  playerObj.supplemental.forceToken = false;
  game.currentGameState.roundState.forceUsedThisPhase += 1;
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: Player ${player} used the Force.`);
  } else {
    gameLog.push(`Player ${player} used the Force.`);
  }

  QueueUseTheForceReactions(player, game.currentGameState);
  return true;
}

/** Cards with a "When you use the Force:" reaction. */
function CardHasUseTheForceReaction(cardId: string): boolean {
  switch (cardId) {
    case "LOF_101": //Yoda — may damage a unit for twice your units
    case "LOF_260": //The Father — may deal 1 damage to itself to regain the Force token
      return true;
    default:
      return false;
  }
}

/**
 * "When you use the Force" reactions belong to the player who spent the token, so only units
 * that player controls trigger. Pushed onto the trigger bag from the single UseTheForce
 * choke point, so every Force-spending card fires them.
 */
function QueueUseTheForceReactions(player: PlayerId, gs: GameState): void {
  for (const unit of GetUnitsForPlayer(player)) {
    if (!CardHasUseTheForceReaction(unit.cardId)) continue;
    if (unit.LostAbilities()) continue;
    gs.triggerBag.push({
      triggerType: "use-the-force",
      cardId: unit.cardId,
      fromPlayer: player,
      playId: unit.playId,
    });
  }
}

/**
 * HMW_234 Ritual Dragon: "While you control a Tatooine base, friendly units enter play ready
 * (including this one)."
 *
 * Read at the moment a unit enters play, from BOTH arena-entry chokepoints — addToArena for played
 * cards and spawnToken for tokens — since "friendly units" covers every way a unit arrives.
 *
 * `enteringCardId` is what makes "including this one" work: a unit's ready flag is decided while it
 * is being constructed, before it is pushed into the arena, so an entering Dragon cannot yet see
 * itself in play and would otherwise arrive exhausted.
 */
export function UnitsEnterPlayReady(gs: GameState, player: PlayerId, enteringCardId?: string): boolean {
  const pState = GetPlayer(gs, player);
  // ASH_224 Elzar Mann — "While you control a Force leader, this unit enters play ready."
  if (enteringCardId === "ASH_224" && LeaderSideTraits(pState.leader.cardId, pState.leader.flipped === true).includes("Force")) return true;
  if (!TraitContains(pState.base.cardId, "Tatooine", pState === gs.player1 ? 1 : 2)) return false;
  if (enteringCardId === "HMW_234") return true;
  return [...pState.groundArena, ...pState.spaceArena].some(
    u => u.cardId === "HMW_234" && !Unit.FromInterface(u).LostAbilities(),
  );
}

/**
 * HMW_001 Asajj Ventress — "For this attack replace any Raid it has or gains with Restore, or
 * vice versa."
 *
 * REPLACEMENT, not exchange: the replaced keyword's value is added to the survivor and the
 * replaced one drops to zero. On LAW_050 Honnah (the only unit printing both, Raid 2 + Restore 2)
 * that is the difference between Restore 4 and Raid 4 — where treating it as a symmetric swap of
 * which amount each site reads leaves her at Raid 2 / Restore 2, a complete no-op.
 *
 * Because the two readings differ, the DIRECTION is a choice the player makes for the attack.
 *
 * Read live at each consumption site rather than snapshotted, which is what makes "any Raid it has
 * OR GAINS" work.
 */
export type RaidRestoreSwap = "to-raid" | "to-restore" | null;

export const SWAP_TO_RAID = "HMW_001_to_raid";
export const SWAP_TO_RESTORE = "HMW_001_to_restore";

export function RaidRestoreSwapDirection(playId: string | undefined, player: PlayerId): RaidRestoreSwap {
  if (!playId) return null;
  const effects = GetCurrentEffectsForPlayer(player);
  if (effects.some(e => e.cardId === SWAP_TO_RAID && e.targetPlayId === playId)) return "to-raid";
  if (effects.some(e => e.cardId === SWAP_TO_RESTORE && e.targetPlayId === playId)) return "to-restore";
  return null;
}

/** The unit's Raid for this attack, after any replacement. */
export function EffectiveRaid(cardId: string, playId: string | undefined, player: PlayerId): number {
  const raid = RaidAmount(cardId, playId, player);
  switch (RaidRestoreSwapDirection(playId, player)) {
    case "to-restore": return 0;                                        // its Raid became Restore
    case "to-raid":    return raid + RestoreAmount(cardId, playId, player);
    default:           return raid;
  }
}

/** The unit's Restore for this attack, after any replacement. */
export function EffectiveRestore(cardId: string, playId: string | undefined, player: PlayerId): number {
  const restore = RestoreAmount(cardId, playId, player);
  switch (RaidRestoreSwapDirection(playId, player)) {
    case "to-raid":    return 0;                                        // its Restore became Raid
    case "to-restore": return restore + RaidAmount(cardId, playId, player);
    default:           return restore;
  }
}

/**
 * Units that attacked `basePlayer`'s base this phase, in attack order.
 *
 * Entries are kept even if the unit has since left play — the ledger is a record of what happened.
 * A card that then targets those units must filter to ones still in play itself.
 */
export function UnitsThatAttackedBase(basePlayer: PlayerId): { fromPlayer: PlayerId; cardId: string; playId: string }[] {
  const game = GetGame();
  if (!game) return [];
  return game.currentGameState.roundState.unitsAttackedThisPhase
    .filter(e => e.attackedBasePlayer === basePlayer)
    .map(({ fromPlayer, cardId, playId }) => ({ fromPlayer, cardId, playId }));
}

/**
 * The live enemy non-leader units that attacked `player`'s base this phase — each once, however
 * many times it attacked. Units that have since left play, or that `player` now controls, drop
 * out. Units immune to an enemy capture are excluded, since the only reader captures them.
 */
export function EnemyNonLeadersThatAttackedBase(player: PlayerId): Unit[] {
  const game = GetGame();
  if (!game) return [];
  const seen = new Set<string>();
  const result: Unit[] = [];
  for (const entry of UnitsThatAttackedBase(player)) {
    if (seen.has(entry.playId)) continue;
    seen.add(entry.playId);
    const unit = GetUnitByPlayId(game.currentGameState, entry.playId);
    if (!unit || unit.controller === player) continue;
    if (Unit.FromInterface(unit).IsLeader() || UnitImmuneToEnemyCapture(unit)) continue;
    result.push(unit);
  }
  return result;
}

/**
 * ASH_038 Purrgil Ultra — "When Played/When Defeated: You may return another friendly non-leader
 * unit to its owner's hand. If you do, deal damage to a unit equal to the returned unit's cost."
 * The shared offer; the return and the damage step resolve in applyAbilityEffect.
 */
export function buildPurrgilUltraOffer(player: PlayerId, selfPlayId: string | undefined): PendingResolution | null {
  const returnable = GetUnitsForPlayer(player)
    .filter(u => u.playId !== selfPlayId && !Unit.FromInterface(u).IsLeader());
  if (returnable.length === 0) return null;
  return optionalTarget("ASH_038", player, returnable.map(u => u.playId),
    "Return another friendly non-leader unit to its owner's hand? Then deal damage equal to its cost to a unit.",
    { yesLabel: "Return a unit" });
}

/**
 * playIds of the upgrades `player` controls — "a friendly upgrade" (ASH_012 Vane). An upgrade on a
 * unit counts by its own controller (whoever played it), except a token, which belongs with the
 * unit it's on — a Shield on a unit you took control of is yours. Fortify upgrades on a base count
 * too. Pure over GameState.
 */
export function UpgradesYouControl(gs: GameState, player: PlayerId): string[] {
  return UpgradeEntriesYouControl(gs, player).map(e => e.playId);
}

/**
 * As `UpgradesYouControl`, but keeping each upgrade's cardId — needed wherever the question is
 * "which COPY of a card is in play as an upgrade", not just "how many upgrades do I control".
 *
 * Note the controller reading: taking control of a unit brings its upgrades along physically but
 * does not change who controls them, so a Pilot riding a ship the opponent stole is still its
 * own controller's upgrade. Token upgrades are the exception — they follow their host.
 */
export function UpgradeEntriesYouControl(
  gs: GameState,
  player: PlayerId,
): Array<{ cardId: string; playId: string }> {
  const onUnits = GetAllUnits(gs).flatMap(u => u.upgrades
    .filter(upg => (IsTokenUpgrade(upg.cardId) ? u.controller : upg.controller) === player)
    .map(upg => ({ cardId: upg.cardId, playId: upg.playId })));
  const onBases = [gs.player1.base, gs.player2.base]
    .flatMap(b => (b.upgrades ?? [])
      .filter(upg => upg.controller === player)
      .map(upg => ({ cardId: upg.cardId, playId: upg.playId })));
  return [...onUnits, ...onBases];
}

/**
 * Every in-play copy of `cardId` that `player` controls, as playIds — units in either arena AND
 * upgrades wherever they are attached.
 *
 * CR 8.29.3a — "The unique copy limit applies to all in-play copies of a unique card, regardless
 * of how that card is in-play." A unique Pilot standing in the ground arena and a second copy
 * riding a Vehicle are two copies, so reading only the arenas silently permits a duplicate.
 */
export function InPlayCopiesControlled(gs: GameState, player: PlayerId, cardId: string): string[] {
  // TWI_116 Clone — a copy "is not unique", so it never counts toward the uniqueness rule.
  const asUnits = GetUnitsForPlayer(player).filter(u => u.cardId === cardId && !u.isClone).map(u => u.playId);
  const asUpgrades = UpgradeEntriesYouControl(gs, player)
    .filter(e => e.cardId === cardId)
    .map(e => e.playId);
  return [...asUnits, ...asUpgrades];
}

/**
 * The unique card `player` controls more than one copy of, with every copy's playId, or null when
 * there is no conflict. The one place that answers "is the uniqueness rule currently violated".
 */
export function DuplicateUniqueCopies(
  gs: GameState,
  player: PlayerId,
): { cardId: string; playIds: string[] } | null {
  const candidates = [
    ...GetUnitsForPlayer(player).map(u => u.cardId),
    ...UpgradeEntriesYouControl(gs, player).map(e => e.cardId),
  ];
  for (const cardId of new Set(candidates)) {
    if (!CardIsUnique(cardId)) continue;
    const playIds = InPlayCopiesControlled(gs, player, cardId);
    if (playIds.length > 1) return { cardId, playIds };
  }
  return null;
}

/**
 * ASH_003 Baylan Skoll — friendly units that are alone in their arena. With `nonLeaderOnly`
 * (his deployed side, "the only non-leader unit you control in its arena") leader units are
 * neither candidates nor counted as company.
 */
export function FriendlyUnitsAloneInArena(gs: GameState, player: PlayerId, nonLeaderOnly: boolean): string[] {
  const p = GetPlayer(gs, player);
  return [p.groundArena, p.spaceArena].flatMap(arena => {
    const counted = nonLeaderOnly ? arena.filter(u => !Unit.FromInterface(u).IsLeader()) : arena;
    return counted.length === 1 ? [counted[0].playId] : [];
  });
}

/**
 * JTL_088 Captain Phasma (On My Command) — "When Played/On Attack: You may give another First
 * Order unit +2/+2 for this phase." Either side's First Order units, never Phasma herself.
 */
export function buildPhasmaOnMyCommandOffer(
  player: PlayerId,
  selfPlayId: string | undefined,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const firstOrder = AllUnits().filter(u =>
    u.playId !== selfPlayId && TraitContains(u.cardId, "First Order", u.controller, u.playId));
  if (firstOrder.length === 0) return continuation;
  return optionalTarget("JTL_088", player, firstOrder.map(u => u.playId),
    "Give another First Order unit +2/+2 for this phase?", { yesLabel: "Give +2/+2", continuation });
}

/**
 * IC27_024 Grand Admiral Thrawn — "When Played/On Attack/When Defeated: You may give an Experience
 * token to another friendly unit. It gains Sentinel for this phase." One builder for all three
 * triggers; on the When Defeated pass Thrawn has already left play, so every friendly unit is
 * "another". The token and the Sentinel go to the same unit, applied in the ability-target handler.
 */
export function buildThrawnExperience(
  player: PlayerId,
  selfPlayId: string | undefined,
  continuation: PendingResolution | null = null,
): PendingResolution | null {
  const others = GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId);
  if (others.length === 0) return continuation;
  return optionalTarget("IC27_024", player, others.map(u => u.playId),
    "Give another friendly unit an Experience token and Sentinel for this phase?",
    { yesLabel: "Give Experience", continuation });
}

/**
 * IC27_008 Princess Leia — "Draw a card, then put a card from your hand on the top or bottom of
 * your deck." Shared by her leader Action and her deployed On Attack. Any card in hand may go back,
 * the drawn one included; the top/bottom choice follows the hand pick (the TWI_004 Yoda flow).
 */
export function buildLeiaDrawAndReturn(
  gs: GameState,
  log: string[],
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  DrawCardForPlayer(gs, log, player);
  if (GetPlayer(gs, player).hand.length === 0) return continuation;
  return { type: "hand-to-deck", cardId: "IC27_008", player, continuation } satisfies HandToDeckPending;
}

/**
 * LAW_017 Han Solo's "friendly tokens" that are CARDS: token units `player` controls and token
 * upgrades they control (a token upgrade follows its host's controller). Credit tokens are friendly
 * tokens too, but they are a counter, not a card, so they are counted separately.
 */
export function FriendlyTokenCardIds(gs: GameState, player: PlayerId): string[] {
  const units = GetUnitsForPlayer(player).filter(u => Unit.FromInterface(u).IsTokenUnit()).map(u => u.playId);
  const upgrades = UpgradeEntriesYouControl(gs, player).filter(e => IsTokenUpgrade(e.cardId)).map(e => e.playId);
  return [...units, ...upgrades];
}

/**
 * TS26_03 Maul — "If it has more different keywords than it has Experience tokens on it". Granted
 * keywords count, and a numeric keyword counts once (DistinctKeywordCount).
 */
export function MaulCanEmpower(unit: UnitInterface): boolean {
  const experience = unit.upgrades.filter(u => u.cardId === "SOR_T01").length;
  return DistinctKeywordCount(unit) > experience;
}

/**
 * TS26_03 Maul — "Choose a unit. If it has more different keywords than it has Experience tokens on
 * it, give an Experience token to it and deal 1 damage to it." Shared by his leader Action, When
 * Deployed and On Attack. Any unit may be chosen; with none that qualifies there is no choice to make.
 */
export function buildMaulChoice(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const units = AllUnits();
  if (!units.some(MaulCanEmpower)) return continuation;
  return {
    type: "ability-target",
    cardId: "TS26_03",
    player,
    helperText: "Choose a unit. If it has more different keywords than Experience tokens, it gets an Experience token and 1 damage.",
    fromPlayIds: units.map(u => u.playId),
    continuation,
  } satisfies AbilityTargetPending;
}

/** LAW_017 Han Solo — "Deal `amount` damage to a unit." Nothing to do at 0, or with no unit. */
export function buildHanDamage(
  player: PlayerId,
  amount: number,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const units = AllUnits();
  if (amount <= 0 || units.length === 0) return continuation;
  return {
    type: "ability-target",
    cardId: "LAW_017_damage",
    player,
    helperText: `Deal ${amount} damage to a unit.`,
    fromPlayIds: units.map(u => u.playId),
    amount,
    continuation,
  } satisfies AbilityTargetPending;
}

/**
 * LAW_017 Han Solo (deployed) On Attack, Credit step — how many Credit tokens to defeat on top of
 * the `alreadyDefeated` token cards. Skipped with no Credits.
 */
export function buildHanCreditCount(
  gs: GameState,
  player: PlayerId,
  alreadyDefeated: number,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const credits = GetPlayer(gs, player).supplemental.creditTokens ?? 0;
  if (credits === 0) return buildHanDamage(player, alreadyDefeated, continuation);
  return {
    type: "choose-one",
    cardId: "LAW_017_credits",
    player,
    options: Array.from({ length: credits + 1 }, (_, n) => ({
      id: String(n),
      label: n === 0 ? "No Credit tokens" : `${n} Credit token${n > 1 ? "s" : ""}`,
    })),
    data: { alreadyDefeated },
    continuation,
  } satisfies ChooseOnePending;
}

/**
 * LAW_017 Han Solo (deployed) — "On Attack: Defeat any number of friendly tokens. Deal damage to a
 * unit equal to the number of tokens defeated this way." Token cards first (any number, zero
 * included), then Credits, then the damage.
 */
export function buildHanTokenDefeat(
  gs: GameState,
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const cards = FriendlyTokenCardIds(gs, player);
  if (cards.length === 0) return buildHanCreditCount(gs, player, 0, continuation);
  return {
    type: "ability-target",
    cardId: "LAW_017_OA",
    player,
    helperText: "Defeat any number of friendly tokens.",
    fromPlayIds: cards,
    needsMultiple: true,
    maxTargets: cards.length,
    continuation,
  } satisfies AbilityTargetPending;
}

/** IC27_166 I've Got A Bad Feeling — the second half: "Give a Shield token to a friendly unit." */
export function buildBadFeelingShield(
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const friendly = GetUnitsForPlayer(player);
  if (friendly.length === 0) return continuation;
  return mandatoryTarget("IC27_166_shield", player, friendly.map(u => u.playId), continuation);
}

/**
 * JTL_089 The Invisible Hand — "When Played/When this unit completes an attack (and survives): You
 * may search the top 8 cards of your deck for a Droid unit, reveal it, and draw it. If it costs 2
 * or less, you may play it for free." The "may" comes first and the search is built only once it's
 * accepted, so passing leaves the deck untouched.
 */
export function buildInvisibleHandOffer(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const game = GetGame();
  if (!game || GetPlayer(game.currentGameState, player).deck.length === 0) return continuation;
  return {
    type: "ability-option",
    cardId: "JTL_089",
    player,
    helperText: `${CardTitle("JTL_089")}: search the top 8 cards of your deck for a Droid unit and draw it?`,
    yesLabel: "Search",
    noLabel: "Skip",
    onYes: null,
    continuation,
  } satisfies AbilityOptionPending;
}

/**
 * The arena a unit is IN right now — read from which array holds it, not its printed arena, so a
 * unit that moved (Blue Leader JTL_096 to the ground) is found where it actually is. Null when the
 * unit isn't in play.
 */
/**
 * Moves an in-play unit from one arena to the other, keeping the same card and playId
 * (HMW_050 Low Altitude Combat — "Move a space unit to the ground arena").
 *
 * The unit is the SAME unit afterwards: damage, upgrades, readiness and its play id all survive,
 * so anything tracking it by playId keeps working. Only where it lives changes — which is why
 * every in-play arena question has to be asked of UnitArenaOf rather than the card's printed
 * arena, as CardArena still reports where the card would normally have entered.
 *
 * Returns false when the unit is not in play, or is already in the destination arena.
 */
export function MoveUnitToArena(
  gs: GameState,
  playId: string,
  destination: "Ground" | "Space",
): boolean {
  if (UnitArenaOf(gs, playId) === destination) return false;
  for (const p of [gs.player1, gs.player2]) {
    const from = destination === "Ground" ? p.spaceArena : p.groundArena;
    const idx = from.findIndex(u => u.playId === playId);
    if (idx === -1) continue;
    const [moved] = from.splice(idx, 1);
    (destination === "Ground" ? p.groundArena : p.spaceArena).push(moved);
    return true;
  }
  return false;
}

export function UnitArenaOf(gs: GameState, playId: string): "Ground" | "Space" | null {
  if ([...gs.player1.groundArena, ...gs.player2.groundArena].some(u => u.playId === playId)) return "Ground";
  if ([...gs.player1.spaceArena, ...gs.player2.spaceArena].some(u => u.playId === playId)) return "Space";
  return null;
}

export const LOST_THE_GAME = "__lost_the_game";

/**
 * Marks a player as having lost the game for a reason other than base damage (SHD_208 Final
 * Showdown).
 *
 * Recorded as a Permanent currentEffect rather than a new GameState field: currentEffects already
 * round-trips through the puzzle hydrator, the puzzle builder and StaticBoard, so this needs no
 * change to those three hand-written mirrors and cannot silently vanish in a stored puzzle.
 *
 * updateDefeatedPlayers rebuilds defeatedPlayers from base HP on every dispatch, so it re-reads
 * this each time rather than the loss being written once and erased by the next action.
 */
export function MarkPlayerLost(gs: GameState, player: PlayerId): void {
  if (PlayerHasLost(gs, player)) return;
  gs.currentEffects.push({ cardId: LOST_THE_GAME, duration: "Permanent", affectedPlayer: player });
}

/** Whether a player has been marked as having lost outright. */
export function PlayerHasLost(gs: GameState, player: PlayerId): boolean {
  return gs.currentEffects.some(e => e.cardId === LOST_THE_GAME && e.affectedPlayer === player);
}

/**
 * "Attack with N units (one at a time)" — SHD_128 Outflank, SHD_145 Headhunting, TWI_123.
 *
 * Each pick is built fresh, only once the previous attack has fully resolved, because the eligible
 * list genuinely changes in between: the last attacker is now exhausted, and either side may have
 * lost units to the exchange. Building all N prompts up front would offer a unit that just died.
 *
 * The remaining count rides in the pending's cardId, matching the `_pay1` convention already used
 * for prefix-dispatched pendings.
 *
 * Returns null when nothing can attack, which is also how the chain terminates.
 */
export const MULTI_ATTACK_PREFIX = "__multiattack:";

export function multiAttackChoices(sourceCardId: string, player: PlayerId, excludePlayId?: string): string[] {
  // SHD_145 Headhunting can't attack bases, so a unit with no enemy in its arena has nothing to attack.
  const hasEnemyInArena = (playId: string) => {
    const gs = GetGameState();
    const arena = UnitArenaOf(gs, playId);
    return GetUnitsForPlayer(player === 1 ? 2 : 1).some(e => UnitArenaOf(gs, e.playId) === arena);
  };
  return GetUnitsForPlayer(player, true)
    .filter(u => CanUnitAttack(u) && u.playId !== excludePlayId
      && (sourceCardId !== "SHD_145" || hasEnemyInArena(u.playId))
      // TS26_59 Brothers — unique units only.
      && (sourceCardId !== "TS26_59" || CardIsUnique(u.cardId)))
    .map(u => u.playId);
}

export function buildMultiAttack(
  sourceCardId: string,
  player: PlayerId,
  remaining: number,
  /**
   * The unit that is ABOUT to attack but has not exhausted yet. The next pick is built while the
   * current attack is still pending, so without this the chain both offers that unit again and
   * believes a pick exists when it is the only attacker.
   */
  excludePlayId?: string,
): AbilityTargetPending | null {
  if (remaining <= 0) return null;
  const eligible = multiAttackChoices(sourceCardId, player, excludePlayId);
  if (eligible.length === 0) return null;
  return {
    type: "ability-target",
    cardId: `${MULTI_ATTACK_PREFIX}${sourceCardId}:${remaining}`,
    player,
    fromPlayIds: eligible,
    // Brothers never offers the first attacker again, even one that has since readied.
    ...(sourceCardId === "TS26_59" && excludePlayId && { excludePlayId }),
    continuation: null,
  };
}

/** Parses a multi-attack pending id back into its source card and remaining count. */
export function parseMultiAttack(cardId: string): { sourceCardId: string; remaining: number } | null {
  if (!cardId.startsWith(MULTI_ATTACK_PREFIX)) return null;
  const [sourceCardId, remaining] = cardId.slice(MULTI_ATTACK_PREFIX.length).split(":");
  return { sourceCardId, remaining: Number(remaining) };
}

/** Units whose static ability reads "Bases can't be healed." */
const BASE_HEALING_PREVENTERS = new Set([
  "TWI_132", // Confederate Tri-Fighter
  "HMW_159", // General Grievous — Scourge of Dathomir
]);

/**
 * "Bases can't be healed." A static ability affecting ALL bases (both players'), active while any
 * printing of it is in play — regardless of who controls it. Base-heal sites across the engine call
 * this to skip the heal (unit healing is unaffected). Base healing is not centralized, so each site
 * guards itself — see the callers of this function.
 */
/** SOR_160 Wolffe's phase-long "Bases can't be healed" — either player's bases, whoever armed it. */
export const WOLFFE_NO_BASE_HEAL = "SOR_160_no_base_heal";

/** Arms SOR_160 Wolffe's "Bases can't be healed for this phase" (his When Played and his On Attack). */
export function PreventBaseHealingThisPhase(gs: GameState, player: PlayerId, log: string[]): void {
  gs.currentEffects.push({ cardId: WOLFFE_NO_BASE_HEAL, duration: "Phase", affectedPlayer: player });
  log.push(`${CardTitle("SOR_160")}: bases can't be healed for this phase.`);
}

export function BaseHealingPrevented(): boolean {
  const game = GetGame();
  if (!game) return false;
  const gs = game.currentGameState;
  // SOR_160 Wolffe — "When Played/On Attack: Bases can't be healed for this phase."
  if (gs.currentEffects.some(e => e.cardId === WOLFFE_NO_BASE_HEAL)) return true;
  for (const pState of [gs.player1, gs.player2]) {
    for (const u of [...pState.groundArena, ...pState.spaceArena]) {
      if (!BASE_HEALING_PREVENTERS.has(u.cardId)) continue;
      if (Unit.FromInterface(u).LostAbilities()) continue;
      return true;
    }
  }
  return false;
}

/**
 * ASH_070 At Attin Safety Droid: "If your base would be dealt more than 4 damage, prevent all but
 * 4 of that damage." A per-instance cap on damage to its controller's own base — only checked
 * when `targetPlayer` (the player whose base is being hit) controls a live Safety Droid. Base
 * damage is not centralized, so each site routes its amount through this before applying it —
 * see the callers of this function.
 */
export function CapBaseDamage(targetPlayer: PlayerId, amount: number): number {
  if (amount <= 4) return amount;
  const game = GetGame();
  if (!game) return amount;
  const hasSafetyDroid = GetUnitsForPlayer(targetPlayer).some(u => {
    if (u.cardId !== "ASH_070") return false;
    const unit = GetUnitInPlay(u.playId, targetPlayer);
    return !!unit && !unit.LostAbilities();
  });
  return hasSafetyDroid ? 4 : amount;
}

/**
 * Applies `amount` damage to `player`'s base: caps it (ASH_070), increments base damage, tracks
 * `baseDamagedThisPhase` (when `byPlayer` is given), and fires the generic when-base-damaged
 * reaction (ASH_204). The single choke point for base damage — call this instead of mutating
 * `base.damage` directly so every future "when your base is dealt damage" card keeps working.
 */
/**
 * JTL_094 Luke Skywalker as a pilot runs his own exit: the player may eject him to the ground
 * arena instead, and that handler RE-CREATES him with addToArena. Routing him here as well would
 * put a second copy in the discard, so every leave-play site skips him.
 */
function upgradeHasBespokeExit(cardId: string): boolean {
  return cardId === "JTL_094";
}

/**
 * Routes an upgrade that has just left play to the zone it legally belongs in.
 *
 * Units have had this chokepoint all along (removeFromArena + pushToDiscard, with an explicit
 * leader-zone branch); upgrades had none, so every removal site invented its own destination and
 * none of them handled the discard or the leader zone at all.
 *
 *  • A LEADER card may only be in the leader zone or in play — never hand, deck or discard. It
 *    goes back to the zone EXHAUSTED, mirroring how a defeated leader UNIT is handled.
 *  • A token upgrade is set aside rather than discarded (CR 7.6.1).
 *  • Everything else goes to its OWNER's discard.
 *
 * Lives here rather than in dispatch-listener so the synchronous base-damage path (HMW_081 Alliance
 * Shield Generator defeating itself inside DealDamageToBase) gets the same bookkeeping.
 */
export function UpgradeLeavesPlay(game: GameState, upgrade: CardInPlay, log: string[]): void {
  MarkUpgradeDefeated(game, (upgrade.controller ?? upgrade.owner) as PlayerId);
  if (upgradeHasBespokeExit(upgrade.cardId)) return;

  const owner = (upgrade.owner ?? upgrade.controller) as PlayerId;

  if (CardIsLeader(upgrade.cardId)) {
    const leader = GetPlayer(game, owner).leader;
    // Guard against a stale card: only reset the zone if this really is that player's leader.
    if (leader.cardId === upgrade.cardId) {
      leader.deployed = false;
      leader.ready = false;
      leader.deployedPlayId = undefined;
    }
    log.push(`${CardTitle(upgrade.cardId)} returned to Player ${owner}'s leader zone exhausted.`);
    return;
  }

  if (IsTokenUpgrade(upgrade.cardId)) {
    log.push(`${CardTitle(upgrade.cardId)} token set aside.`);
    return;
  }

  // ASH_161 Zeb Orrelios — "When a friendly upgrade is defeated: Deal 1 damage to a base." The
  // declared `when-upgrade-detached` trigger type is never dispatched anywhere, so this hooks the
  // real chokepoint instead. Mandatory and targetless in practice: it always hits the enemy base.
  const zebs161 = [...GetPlayer(game, owner).groundArena, ...GetPlayer(game, owner).spaceArena]
    .filter(u => u.cardId === "ASH_161" && !Unit.FromInterface(u).LostAbilities());
  if (zebs161.length > 0 && !IsTokenUpgrade(upgrade.cardId)) {
    for (let i = 0; i < zebs161.length; i++) {
      DealDamageToBase(game, owner === 1 ? 2 : 1, 1, owner);
      log.push(`${CardTitle("ASH_161")}: dealt 1 damage to player ${owner === 1 ? 2 : 1}'s base.`);
    }
  }

  // TWI_069 Roger Roger — "When Defeated: Attach this upgrade to a friendly Battle Droid token."
  // It never reaches the discard while a token is available to take it, so this sits ahead of the
  // discard below. Its own host has already been removed by the time this runs, so any remaining
  // Battle Droid token is by definition a different one.
  if (upgrade.cardId === "TWI_069") {
    const droid069 = [...GetPlayer(game, owner).groundArena, ...GetPlayer(game, owner).spaceArena]
      .find(u => u.cardId === "TWI_T01" || u.cardId === "TS26_T01");
    if (droid069) {
      droid069.upgrades.push({
        cardId: "TWI_069",
        playId: String(game.nextPlayId++),
        owner,
        controller: owner,
      });
      log.push(`${CardTitle("TWI_069")}: re-attached to ${CardTitle(droid069.cardId)}.`);
      return;
    }
  }

  GetPlayer(game, owner).discard.unshift({
    cardId: upgrade.cardId,
    playId: upgrade.playId,
    owner,
    controller: owner,
    turnDiscarded: game.currentRound,
    discardEffect: "",
  });
  log.push(`${CardTitle(upgrade.cardId)} was put into Player ${owner}'s discard.`);
}

/** The player whose base the upgrade `playId` is attached to, or null when it isn't on a base. */
export function BaseUpgradeHolder(gs: GameState, playId: string): PlayerId | null {
  for (const player of [1, 2] as PlayerId[]) {
    if ((GetPlayer(gs, player).base.upgrades ?? []).some(u => u.playId === playId)) return player;
  }
  return null;
}

/**
 * HMW_060 Vice Admiral Rampart — "If an upgrade on your base would be defeated, you may defeat this
 * unit instead." The Rampart that may replace the defeat of an upgrade on `basePlayer`'s base, or
 * null. "Your base" is his controller's, so only a Rampart `basePlayer` controls qualifies; he is
 * unique, so there is never more than one, and one that has lost its abilities offers nothing.
 */
export function BaseUpgradeDefeatReplacer(gs: GameState, basePlayer: PlayerId): UnitInterface | null {
  const pState = GetPlayer(gs, basePlayer);
  return [...pState.groundArena, ...pState.spaceArena]
    .find(u => u.cardId === "HMW_060" && !Unit.FromInterface(u).LostAbilities()) ?? null;
}

/**
 * The plain half of defeating an upgrade on a base: takes it off and routes it through
 * UpgradeLeavesPlay (owner's discard, ASH_161 Zeb's reaction). Offers NO replacement — that is
 * defeatBaseUpgrade's job in dispatch-listener, which every non-cost removal goes through; a
 * synchronous site that can't return a prompt queues a "base-upgrade-defeat" trigger instead.
 * Returns the removed upgrade, or null when `playId` isn't on that base.
 */
export function RemoveUpgradeFromBase(
  gs: GameState,
  log: string[],
  basePlayer: PlayerId,
  playId: string,
): CardInPlay | null {
  const base = GetPlayer(gs, basePlayer).base;
  const upgrade = (base.upgrades ?? []).find(u => u.playId === playId);
  if (!upgrade) return null;
  base.upgrades = (base.upgrades ?? []).filter(u => u.playId !== playId);
  UpgradeLeavesPlay(gs, upgrade, log);
  return upgrade;
}

/** True while the defeat of base upgrade `playId` is held in the trigger bag awaiting HMW_060. */
function BaseUpgradeDefeatQueued(gs: GameState, playId: string): boolean {
  return gs.triggerBag.some(t => t.triggerType === "base-upgrade-defeat" && t.playId === playId);
}

/**
 * HMW_081 Alliance Shield Generator — "If attached base would be dealt 5 or more damage, prevent
 * that damage. If you do, defeat this upgrade and draw a card."
 *
 * Replaces the ENTIRE instance, not the excess, and it is per-instance: two separate 7-damage
 * hits are two separate checks, and the second lands because the first spent the upgrade.
 *
 * Checked against the INCOMING amount, before CapBaseDamage. "Would be dealt 5 or more" reads on
 * the damage as thrown, and both effects belong to the defender anyway, so taking the stronger of
 * the two is the outcome that player would choose regardless.
 *
 * HMW_060 Vice Admiral Rampart may replace the "defeat this upgrade". The prevention is the
 * "If you do" condition here, not the defeat, so the prevention and the draw happen regardless of
 * how that is answered — and CR 9.2 would keep the draw even if the defeat were the condition.
 * The prevention must apply to THIS hit, synchronously, so it stays inline; only the defeat waits
 * in the trigger bag (this function can't return a prompt) when a Rampart could take its place.
 * A generator waiting there is already spent and does not prevent a second hit meanwhile.
 *
 * Returns true when the damage was prevented and the caller should stop.
 */
function preventBigBaseHit(gs: GameState, player: PlayerId, amount: number): boolean {
  if (amount < 5) return false;
  const base = GetPlayer(gs, player).base;
  const shield = (base.upgrades ?? [])
    .find(u => u.cardId === "HMW_081" && !BaseUpgradeDefeatQueued(gs, u.playId));
  if (!shield) return false;

  const owner = (shield.owner ?? shield.controller ?? player) as PlayerId;
  const log = GetGame()?.gameLog ?? [];
  log.push(`${CardTitle("HMW_081")}: prevented ${amount} damage to Player ${player}'s base.`);
  if (BaseUpgradeDefeatReplacer(gs, player)) {
    gs.triggerBag.push({
      triggerType: "base-upgrade-defeat",
      cardId: "HMW_081",
      fromPlayer: player,
      playId: shield.playId,
      nested: gs.triggerBag.length > 0,
    });
  } else {
    RemoveUpgradeFromBase(gs, log, player, shield.playId);
    log.push(`${CardTitle("HMW_081")} was defeated.`);
  }
  DrawCardForPlayer(gs, log, owner);
  return true;
}

/**
 * HMW_171 Trap Field — "When a non-leader ground unit enters play (including token units): You
 * may defeat this upgrade. If you do, deal 3 damage to that unit."
 *
 * Queued from the two places a unit reaches an arena (`addToArena` for played/returned units and
 * `spawnToken` for tokens) at the moment of entry, rather than read back from the
 * cardsEnteredPlayThisPhase ledger afterwards.
 *
 * "A ground unit" is unqualified, so a player's own Trap Field can fire on their own unit; the
 * trigger is queued for every player holding one.
 */
export function QueueUnitEnteredPlayReaction(gs: GameState, unit: UnitInterface): void {
  QueueGreefKargaReaction(gs, unit);
  if (CardIsLeader(unit.cardId)) return;
  if ((CardArena(unit.cardId) ?? "Ground") !== "Ground") return;
  const nested = gs.triggerBag.length > 0;
  for (const player of [1, 2] as PlayerId[]) {
    const hasTrap = LiveBaseUpgrades(gs, player).some(u => u.cardId === "HMW_171");
    if (!hasTrap) continue;
    gs.triggerBag.push({
      triggerType: "unit-entered-play",
      cardId: "HMW_171",
      fromPlayer: player,
      playId: unit.playId,
      nested,
    });
  }
}

/**
 * ASH_017 Greef Karga — "When you PLAY OR CREATE a unit: [You may exhaust this leader. If you do,]
 * give an Advantage token to that unit."
 *
 * Both halves of "play or create" funnel through QueueUnitEnteredPlayReaction, which addToArena
 * calls for a played unit and spawnToken calls for a token — so hooking that one function covers
 * both, and adding a second call at the play site double-fires. Only the unit's OWN controller reacts, and Greef never
 * fires off his own arrival — a deployed Greef entering play is not "a unit you played" for
 * himself, and the front side is in the leader zone anyway.
 *
 * One trigger per unit. The front side pays an exhaust, so when several tokens arrive at once only
 * the first prompt can be taken; the rest find him exhausted and do nothing.
 */
export function QueueGreefKargaReaction(gs: GameState, unit: UnitInterface): void {
  const leader = GetPlayer(gs, unit.controller).leader;
  if (leader.cardId !== "ASH_017" || LeaderAbilitiesIgnored()) return;
  if (leader.deployed && leader.deployedPlayId === unit.playId) return; // not his own entry
  if (!leader.deployed && !leader.ready) return; // the exhaust is the cost
  gs.triggerBag.push({
    triggerType: "card-played-reaction",
    cardId: "ASH_017",
    fromPlayer: unit.controller,
    playId: unit.playId,
    nested: gs.triggerBag.length > 0,
  });
}

/** JTL_074 Close the Shield Gate — the armed one-shot prevention on a base (affectedPlayer = the base's player). */
export const BASE_NEXT_HIT_PREVENTED = "JTL_074_next_hit";

// What is currently resolving, most specific first: playIds and/or cardIds. Set by the engine at each
// dispatch and trigger, so the ~90 base-damage sites need not each name their unit.
let damageSources: string[] = [];
export function SetDamageSources(...sources: (string | undefined | null)[]): void {
  // A pending id may carry a step suffix (LOF_148_base) — the card id is the part before it.
  damageSources = sources.filter((s): s is string => !!s)
    .map(s => /^[A-Z][A-Z0-9]*_T?\d+/.exec(s)?.[0] ?? s);
}

/** SEC_077 Retaliation — notes the unit(s) behind this instance of base damage. */
function recordBaseDamagingUnit(gs: GameState, byPlayer: PlayerId | undefined, sourcePlayId: string | undefined): void {
  const units = GetAllUnits(gs);
  for (const source of sourcePlayId ? [sourcePlayId] : damageSources) {
    const found = units.filter(u => u.playId === source
      || (u.cardId === source && (byPlayer === undefined || u.controller === byPlayer)));
    if (found.length === 0) continue;
    const ledger = gs.roundState.unitsDamagedBaseThisPhase ??= [];
    for (const u of found) if (!ledger.includes(u.playId)) ledger.push(u.playId);
    // LAW_205 Flash the Vents asks whether THIS unit damaged a base during its attack.
    for (const e of gs.currentEffects) {
      if (e.cardId === "LAW_205_after" && found.some(u => u.playId === e.targetPlayId)) e.value = 1;
    }
    return;
  }
}
export function DealDamageToBase(
  gs: GameState,
  player: PlayerId,
  amount: number,
  byPlayer?: PlayerId,
  /** Combat damage — an attack on the base, including Overwhelm excess (CR 7.5.7.d). */
  combat = false,
  /** The unit dealing it (playId), when the call site knows better than the ambient source. */
  sourcePlayId?: string,
): void {
  // HMW_185 Ty Yorrick — ability damage only (an attack's damage to a base is combat damage).
  if (!combat) amount += TyYorrickBonus(gs, byPlayer, player);
  // JTL_074 Close the Shield Gate — "The next time damage would be dealt to it this phase, prevent that
  // damage." One shot, spent by the first instance that would actually deal damage.
  if (amount > 0) {
    const gate = gs.currentEffects.findIndex(e => e.cardId === BASE_NEXT_HIT_PREVENTED && e.affectedPlayer === player);
    if (gate !== -1) {
      gs.currentEffects.splice(gate, 1);
      GetGame()?.gameLog.push(`${CardTitle("JTL_074")}: prevented ${amount} damage to Player ${player}'s base.`);
      return;
    }
  }
  // HMW_081 Alliance Shield Generator replaces the whole instance before anything else reads it.
  if (preventBigBaseHit(gs, player, amount)) return;
  amount = CapBaseDamage(player, amount);
  GetPlayer(gs, player).base.damage += amount;
  // SEC_041 Populist Advisor — "When an enemy unit deals combat damage to your base: gains Sentinel for this phase."
  if (combat && amount > 0) {
    for (const u of GetUnitsForPlayer(player)) {
      if (u.cardId === "SEC_041" && !Unit.FromInterface(u).LostAbilities()) {
        gs.currentEffects.push({ cardId: "SEC_041", duration: "Phase", affectedPlayer: player, targetPlayId: u.playId });
      }
    }
  }
  // TS26_73 Moralo Eval — "When your base is dealt combat damage: You may deal 1 damage to a unit."
  if (combat && amount > 0) {
    for (const u of GetUnitsForPlayer(player)) {
      if (u.cardId !== "TS26_73" || Unit.FromInterface(u).LostAbilities()) continue;
      gs.triggerBag.push({ triggerType: "when-base-damaged", cardId: "TS26_73", fromPlayer: player, playId: u.playId, nested: true });
    }
  }
  if (amount > 0) recordBaseDamagingUnit(gs, byPlayer, sourcePlayId);
  if (byPlayer !== undefined) {
    gs.roundState.baseDamagedThisPhase ??= [];
    gs.roundState.baseDamagedThisPhase.push({ byPlayer, target: player, amount });
  }
  QueueWhenBaseDamagedReaction(gs, player, amount);
  QueueHeavyDamageReaction(gs, byPlayer, amount, { damagedBasePlayer: player });
  if (!combat) QueueChamSyndullaReaction(gs, player, { damagedBasePlayer: player });
}

/**
 * Heals `amount` damage from a player's base, floored at 0. Shared by every card that
 * heals a base (Grassroots Resistance, Lost and Forgotten, …).
 */
/** The player has already taken an action this phase (SEC_145). */
export const ACTED_THIS_PHASE = "ACTED_THIS_PHASE";
/** SEC_194: the player's latest action was an attack on a base. Cleared when they take another. */
export const ATTACKED_BASE_LAST_ACTION = "ATTACKED_BASE_LAST_ACTION";

/** "If a base was healed this phase" (TS26_38 Dooku's Solar Sailer). */
export const BASE_HEALED_THIS_PHASE = "BASE_HEALED_THIS_PHASE";

/**
 * The ONLY way damage is healed from a base (a guard test bans direct writes). Applies TWI_132
 * Confederate Tri-Fighter's "Bases can't be healed", caps the heal at the base's damage, and queues
 * "When you heal damage from your base" reactions with the amount actually healed (IC27_026 Darth
 * Sidious). Returns that amount.
 */
export function HealBaseForPlayer(
  gs: GameState,
  player: PlayerId,
  amount: number,
  gameLog: string[],
  fromCardId?: string,
): number {
  if (BaseHealingPrevented()) return 0; // TWI_132 Confederate Tri-Fighter
  const playerObj = player === 1 ? gs.player1 : gs.player2;
  const healed = Math.min(amount, playerObj.base.damage);
  if (healed <= 0) return 0;
  playerObj.base.damage -= healed;
  if (!gs.currentEffects.some(e => e.cardId === BASE_HEALED_THIS_PHASE)) {
    gs.currentEffects.push({ cardId: BASE_HEALED_THIS_PHASE, duration: "Phase", affectedPlayer: player });
  }
  const prefix = fromCardId ? `${CardTitle(fromCardId)}: ` : "";
  gameLog.push(`${prefix}healed ${healed} damage from Player ${player}'s base.`);
  for (const u of [...playerObj.groundArena, ...playerObj.spaceArena]) {
    if (u.cardId !== "IC27_026" || Unit.FromInterface(u).LostAbilities()) continue;
    gs.triggerBag.push({
      triggerType: "when-base-healed", cardId: "IC27_026", fromPlayer: player, playId: u.playId,
      context: { amount: healed }, nested: true,
    });
  }
  return healed;
}

/**
 * Marks one simultaneous defeat (a sweep, a wipe, a combat trade) that began with an active
 * IC27_172 Razor Crest in play. See WhenDefeatedAbilitiesSuppressed.
 */
export const RAZOR_CREST_DEFEAT_BATCH = "IC27_172_defeat_batch";

/**
 * IC27_172 Razor Crest — "Each unit (including friendly units) loses all 'When Defeated'
 * abilities." Printed, upgrade-granted and field-granted alike. Read as last-known information: a
 * Razor Crest leaving play in the SAME defeat as another unit still applies to it, which the
 * defeat-batch marker carries once the Crest itself is gone. A blanked Razor Crest takes nothing.
 */
export function WhenDefeatedAbilitiesSuppressed(): boolean {
  const game = GetGame();
  if (!game) return false;
  if (game.currentGameState.currentEffects.some(e => e.cardId === RAZOR_CREST_DEFEAT_BATCH)) return true;
  return RazorCrestActive();
}

/** An IC27_172 Razor Crest with its abilities is in play, on either side. */
export function RazorCrestActive(): boolean {
  return AllUnits().some(u => u.cardId === "IC27_172" && !Unit.FromInterface(u).LostAbilities());
}

/**
 * A "When Played/When Defeated" ability is one ability that is BOTH, so losing When Defeated
 * abilities takes its When Played half with it (IC27_172 Razor Crest).
 */
export function WhenPlayedLostWithWhenDefeated(cardId: string): boolean {
  return CardText(cardId).includes("When Played/When Defeated") && WhenDefeatedAbilitiesSuppressed();
}

/**
 * True when `unit` has a "When Defeated" ability that another card could use (Chimaera JTL_039).
 * Covers the three ways a unit can have one: printed on the card, granted by an upgrade (Droid
 * Cohort TWI_218, Second Chance SHD_053, Inspiring Mentor SHD_104), or granted to every other
 * friendly unit by General Krell (SOR_105).
 */
export function UnitHasWhenDefeatedAbility(unit: Unit): boolean {
  if (unit.LostAbilities() || WhenDefeatedAbilitiesSuppressed()) return false;
  if (CardText(unit.cardId).includes("When Defeated")) return true;
  // Upgrades whose text grants the attached unit a When Defeated.
  if (unit.upgrades.some(u => ["TWI_218", "TWI_169", "SHD_053", "SHD_104", "IC27_085", "SEC_156", "LAW_201", "LAW_141", "TS26_52", "TS26_35", "SEC_039", "JTL_073"].includes(u.cardId))) return true;
  // ASH_063 Bo-Katan's Gauntlet — granted to each other friendly non-token unit.
  if (!unit.IsTokenUnit() && GetUnitsForPlayer(unit.controller).some(u => u.cardId === "ASH_063" && !Unit.FromInterface(u).LostAbilities() && u.playId !== unit.playId)) return true;
  // TWI_129 In Defense of Kamino — granted for the phase to each friendly Republic unit.
  if (GetGame()?.currentGameState.currentEffects.some(e => e.cardId === "TWI_129" && e.targetPlayId === unit.playId)) return true;
  // TWI_103 Pyrrhic Assault — "For this phase, each friendly unit gains 'When Defeated: …'."
  if (GetGame()?.currentGameState.currentEffects.some(e => e.cardId === "TWI_103" && e.affectedPlayer === unit.controller)) return true;
  return GetUnitsForPlayer(unit.controller)
    .some(u => u.cardId === "SOR_105" && !Unit.FromInterface(u).LostAbilities() && u.playId !== unit.playId);
}

/**
 * True when `unit` has no abilities right now (HMW_141 Rex — "Friendly units with no abilities").
 *
 * A unit that has lost all its abilities has none. Otherwise it needs blank printed text AND
 * nothing granting it one: no keyword from any source (Home One's Restore aura, a Sentinel
 * upgrade, …), no granted When Defeated, and no upgrade/effect handing the host an On Attack or
 * Action. Tokens attached to it (Experience, Shield) carry their own text but give the HOST
 * nothing, so they don't disqualify it.
 *
 * Printed text is checked first: it is cheap, and it keeps the keyword lookups — some of which
 * read a unit's stats — away from every card that prints a stat-dependent ability, so calling
 * this from inside CurrentPower/TotalHP can't recurse.
 */
export function UnitHasNoAbilities(unit: Unit): boolean {
  if (unit.LostAbilities()) return true;
  if (CardText(unit.cardId).trim() !== "") return false;
  if (HasKeyword(unit.cardId, "Any", unit.playId, unit.controller)) return false;
  if (UnitHasWhenDefeatedAbility(unit)) return false;
  if (unit.upgrades.some(u =>
    UpgradeGrantsOnAttack(u.cardId, unit.controller, u.playId) || UpgradeGrantsHostAction(u.cardId))) {
    return false;
  }
  return !GetCurrentEffectsForPlayer(unit.controller).some(
    e => e.targetPlayId === unit.playId && EffectGrantsOnAttack(e.cardId),
  );
}

/**
 * Gives a unit a +X/+X (or –X/–X, when `amount` is negative) modifier for this phase.
 * Shared by every card with a "for this phase" stat modifier — the amount rides on the
 * effect's `value`, so Unit.CurrentPower/TotalHP read it generically and no per-card
 * case is needed.
 */
/**
 * Gives `target` a keyword for the phase via a current effect keyed to `sourceCardId`. The keyword
 * dictionaries read effects with `GetCurrentEffectsForPlayer(<the unit's controller>)`, so the
 * effect must be filed under the TARGET's controller — which is the enemy player when a card hands
 * a keyword to an opposing unit (SEC_048 Captain Rex).
 */
/**
 * SEC_048 Captain Rex — "When Played/When this unit completes an attack: Give this unit and an
 * enemy unit Sentinel for this phase." Shared by both triggers.
 *
 * Rex's own grant is applied immediately rather than in the target handler: the ability is
 * mandatory and does as much as it can, so with no enemy on the board he still gains Sentinel and
 * there is simply nothing to prompt for.
 */
export function buildCaptainRexSentinel(
  player: PlayerId,
  playId: string | undefined,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const gameLog = GetGame()?.gameLog ?? [];
  const rex = playId ? GetUnitInPlay(playId, player) : null;
  if (rex) GrantKeywordForPhase("SEC_048", rex, gameLog, "Sentinel");

  const enemies = GetUnitsForPlayer(player === 1 ? 2 : 1);
  if (enemies.length === 0) return continuation;
  return {
    type: "ability-target",
    cardId: "SEC_048",
    player,
    sourcePlayId: playId,
    fromPlayIds: enemies.map(u => u.playId),
    continuation,
  } as PendingResolution;
}

export function GrantKeywordForPhase(
  sourceCardId: string,
  target: Unit,
  gameLog: string[],
  keywordName: string,
): void {
  const gs = GetGameState();
  gs.currentEffects.push({
    cardId: sourceCardId,
    duration: "Phase",
    affectedPlayer: target.controller,
    targetPlayId: target.playId,
  });
  gameLog.push(`${CardTitle(sourceCardId)}: gave ${keywordName} to ${CardTitle(target.cardId)} for this phase.`);
}

export function GiveStatModForPhase(
  sourceCardId: string,
  target: Unit,
  amount: number,
  gameLog: string[],
): void {
  const gs = GetGameState();
  gs.currentEffects.push({
    cardId: PHASE_STAT_MOD,
    duration: "Phase",
    affectedPlayer: target.controller,
    targetPlayId: target.playId,
    value: amount,
  });
  const sign = amount >= 0 ? "+" : "–";
  const mag = Math.abs(amount);
  gameLog.push(`${CardTitle(sourceCardId)}: gave ${sign}${mag}/${sign}${mag} to ${CardTitle(target.cardId)} for this phase.`);
}

/**
 * Gives a unit a +X/+0 (or –X/–0, when `amount` is negative) power-only modifier. Sibling of
 * GiveStatModForPhase for cards that move power without touching HP; `duration` lets the same
 * helper serve "for this phase" and "for this attack" cards.
 */
/**
 * Gives `target` an HP-only modifier (+0/+X or –0/–X). The counterpart of GivePowerMod — used by
 * cards whose buff must not raise power, e.g. Chirrut Îmwe (SOR_004) "+0/+2 for this phase".
 */
export function GiveHpMod(
  sourceCardId: string,
  target: UnitInterface,
  amount: number,
  duration: EffectDuration,
  gameLog: string[],
): void {
  const gs = GetGameState();
  gs.currentEffects.push({
    cardId: HP_MOD,
    duration,
    affectedPlayer: target.controller,
    targetPlayId: target.playId,
    value: amount,
  });
  gameLog.push(`${CardTitle(sourceCardId)}: ${CardTitle(target.cardId)} gets +0/${amount >= 0 ? "+" : ""}${amount}.`);
}

export function GivePowerMod(
  sourceCardId: string,
  target: UnitInterface,
  amount: number,
  duration: EffectDuration,
  gameLog: string[],
): void {
  const gs = GetGameState();
  gs.currentEffects.push({
    cardId: POWER_MOD,
    duration,
    affectedPlayer: target.controller,
    targetPlayId: target.playId,
    value: amount,
  });
  const sign = amount >= 0 ? "+" : "–";
  const scope = duration === "ForAttack" ? "this attack" : "this phase";
  gameLog.push(`${CardTitle(sourceCardId)}: gave ${sign}${Math.abs(amount)}/+0 to ${CardTitle(target.cardId)} for ${scope}.`);
}

export function GetHand(player: PlayerId): Card[] {
  const game = GetGame();
  if (!game) {
    return [];
  }

  const playerObj = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  return playerObj.hand;
}

/**
 * Returns true if the given card IDs collectively have at least the specified aspect icons.
 * aspects may contain duplicates (e.g. ["Aggression", "Aggression"] requires two icons).
 */
export function CardsCanDisclose(cardIds: string[], aspects: string[]): boolean {
  const required: Record<string, number> = {};
  for (const a of aspects) required[a] = (required[a] ?? 0) + 1;
  const available: Record<string, number> = {};
  for (const id of cardIds) {
    for (const a of CardAspects(id)) available[a] = (available[a] ?? 0) + 1;
  }
  for (const [aspect, count] of Object.entries(required)) {
    if ((available[aspect] ?? 0) < count) return false;
  }
  return true;
}

/**
 * Returns true if the player's hand collectively has at least the specified aspect icons.
 * aspects may contain duplicates (e.g. ["Aggression", "Aggression"] requires two Aggression icons).
 */
export function CanDisclose(player: PlayerId, aspects: string[]): boolean {
  return CardsCanDisclose(GetHand(player).map(c => c.cardId), aspects);
}

/** The five aspects Leia (SEC_004) may disclose — Villainy is deliberately not among them. */
export const SEC_004_ASPECTS = ["Vigilance", "Command", "Aggression", "Cunning", "Heroism"];

/** The six card aspects — the options for LAW_101 Lawbringer's "Choose an aspect". */
export const LAWBRINGER_ASPECTS = ["Vigilance", "Command", "Aggression", "Cunning", "Heroism", "Villainy"];

/** True when the player's hand holds a card carrying at least one of the given aspects. */
export function CanDiscloseAnyOf(player: PlayerId, aspects: string[]): boolean {
  return GetHand(player).some(c => CardAspects(c.cardId).some(a => aspects.includes(a)));
}

/** Units sharing no aspect at all with the disclosed card. */
export function UnitsNotSharingAspectWith(disclosedCardId: string): Unit[] {
  const disclosed = new Set(CardAspects(disclosedCardId));
  return AllUnits().filter(u => !CardAspects(u.cardId).some(a => disclosed.has(a)));
}

/** How many DIFFERENT aspects a card has (Command,Heroism → 2; Command,Command → 1). */
export function DistinctAspectCount(cardId: string): number {
  return new Set(CardAspects(cardId)).size;
}

/** The number of different card costs among the cards in a player's discard pile. */
export function DistinctCostsInDiscard(player: PlayerId): number {
  const game = GetGame();
  if (!game) return 0;
  const pState = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  return new Set(pState.discard.map(d => CardCost(d.cardId) ?? 0)).size;
}

/** The set of different aspects across all units a player controls. */
export function DistinctAspectsAmongUnits(player: PlayerId): Set<string> {
  const aspects = new Set<string>();
  for (const unit of GetUnitsForPlayer(player)) {
    for (const aspect of CardAspects(unit.cardId)) aspects.add(aspect);
  }
  return aspects;
}

/** True when the player's discard pile contains at least one card with the given aspect. */
export function PlayerHasAspectInDiscard(player: PlayerId, aspect: string): boolean {
  const game = GetGame();
  if (!game) return false;
  const pState = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  return pState.discard.some(c => CardAspects(c.cardId).includes(aspect));
}

export function UnitWasDefeatedThisPhase(player: PlayerId, trait?: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const defeatedUnits = game.currentGameState.roundState.cardsLeftPlayThisPhase.filter(defeated => defeated.fromPlayer === player && (defeated.reason === "defeated" || defeated.reason === "token-defeated"));
  if (trait) {
    return defeatedUnits.some(defeated => TraitContains(defeated.cardId, trait, defeated.fromPlayer));
  }

  return defeatedUnits.length > 0;
}

export function UnitsDefeatedThisPhaseCount(player: PlayerId): number {
  const game = GetGame();
  if (!game) return 0;
  return game.currentGameState.roundState.cardsLeftPlayThisPhase.filter(
    d => d.fromPlayer === player && (d.reason === "defeated" || d.reason === "token-defeated"),
  ).length;
}

/**
 * TS26_02 Anakin Skywalker / TS26_04 Padmé Amidala (leader side) — "If 2 or more friendly units
 * entered play this phase (including tokens and leaders)". Counted by who controlled each unit AS
 * IT ENTERED, so one that has since changed sides still counts, and one that has left play too.
 * Returns the distinct playIds; the caller filters for the ones still in play.
 */
export function FriendlyUnitsEnteredPlayThisPhase(player: PlayerId): string[] {
  const game = GetGame();
  if (!game) return [];
  const entered = game.currentGameState.roundState.cardsEnteredPlayThisPhase
    .filter(e => e.fromPlayer === player)
    .map(e => e.playId);
  return [...new Set(entered)];
}

/**
 * TS26_02 Anakin / TS26_04 Padmé (deployed) — "another friendly unit that entered play this phase":
 * friendly NOW, whoever it entered under, and not the leader unit itself.
 */
export function OtherFriendlyUnitsThatEnteredPlayThisPhase(player: PlayerId, selfPlayId: string): UnitInterface[] {
  const game = GetGame();
  if (!game) return [];
  const entered = new Set(game.currentGameState.roundState.cardsEnteredPlayThisPhase.map(e => e.playId));
  return GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId && entered.has(u.playId));
}

/** Whether `player` has attacked with a token unit this phase (TS26_07 Asajj Ventress). */
export function TokenUnitAttackedThisPhase(player: PlayerId): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.roundState.unitsAttackedThisPhase
    .some(a => a.fromPlayer === player && Unit.CardIsTokenUnit(a.cardId));
}

export function UnitAttackedThisPhase(player: PlayerId, trait?: string, another?: boolean, playId?: string): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  let attackedUnits = game.currentGameState.roundState.unitsAttackedThisPhase.filter(attacked => attacked.fromPlayer === player);

  if (another && !playId) {
    throw new Error("playId is required when another is true");
  }

  if (another && playId) {
    attackedUnits = attackedUnits.filter(attacked => attacked.playId !== playId);
  }

  if (trait) {
    /*
      not relevant now, but keep in mind that if a unit loses the Force trait during an attack,
      it will be "put" in this array with its original traits; will only be relevant if Nameless Terror
      becomes meta and some future card requires a Force unit to attack
    */
    return attackedUnits.some(attacked => TraitContains(attacked.cardId, trait, attacked.fromPlayer));
  }

  return attackedUnits.length > 0;
}

/**
 * PlayIds of units that attacked this phase (either player) and are still in play, optionally
 * filtered to a trait. Used by cards that reference "a unit that attacked this phase"
 * (JTL_004 Rose Tico — a Vehicle unit; LOF_005 Morgan Elsbeth — a friendly unit).
 */
export function AttackedThisPhasePlayIds(opts: { trait?: string; player?: PlayerId } = {}): string[] {
  const game = GetGame();
  if (!game) return [];
  let attacked = game.currentGameState.roundState.unitsAttackedThisPhase;
  if (opts.player) attacked = attacked.filter(a => a.fromPlayer === opts.player);
  if (opts.trait) attacked = attacked.filter(a => TraitContains(a.cardId, opts.trait!, a.fromPlayer));
  const inPlay = new Set(AllUnits().map(u => u.playId));
  return attacked.filter(a => inPlay.has(a.playId)).map(a => a.playId);
}

export function CardWasPlayedThisPhase(player: PlayerId, trait?: string, type?: CardTypes): boolean {
  const game = GetGame();
  if (!game) {
    return false;
  }

  const playedCards = game.currentGameState.roundState.cardsPlayedThisPhase.filter(played => played.fromPlayer === player);
  if (trait) {
    return playedCards.some(played => TraitContains(played.cardId, trait, played.fromPlayer));
  }

  if (type) {
    return playedCards.some(played => CardType(played.cardId) === type);
  }

  return playedCards.length > 0;
}

/**
 * Upgrades that can't be defeated by an OPPONENT's card abilities — e.g. Luke Skywalker
 * (JTL_012) deployed as a Pilot. Their own controller's abilities can still defeat them,
 * and combat/unit defeat still removes them with the unit.
 */
/** LOF_043 The Tragedy of Plagueis — "it can't be defeated by having no remaining HP" this phase. */
export function SurvivesNoHp(gs: GameState, unit: { playId: string }): boolean {
  return gs.currentEffects.some(e => e.cardId === "LOF_043_survives" && e.targetPlayId === unit.playId);
}

/** SEC_061 Willrow Hood — his only friendly upgrade can't be defeated or returned by enemy card abilities. */
export function UpgradeProtectedFromEnemies(
  host: { cardId: string; controller: PlayerId; upgrades: { cardId: string; playId?: string; controller?: PlayerId }[] },
  upgrade: { cardId: string; playId?: string },
): boolean {
  if (UpgradeImmuneToEnemyAbilities(upgrade.cardId)) return true;
  if (host.cardId !== "SEC_061" || Unit.FromInterface(host as never).LostAbilities()) return false;
  const friendly = host.upgrades.filter(u => u.controller === host.controller);
  return friendly.length === 1 && friendly[0].playId === upgrade.playId;
}

export function UpgradeImmuneToEnemyAbilities(upgradeCardId: string): boolean {
  return upgradeCardId === "JTL_012";
}

/**
 * Upgrades whose text is "Attached unit can't ready" — a persistent restriction, not a one-off
 * exhaust. Listed here so every readying path shares one definition.
 */
const CANT_READY_UPGRADES = [
  "SHD_193", // Frozen in Carbonite
  "IC27_150", // Frozen in Carbonite (reprint)
  "LAW_077", // Shadow of Stygeon Prime
];

/**
 * True when this unit is allowed to ready right now. Two things forbid it:
 *  - SOR_186 No Good to Me Dead — "that unit can't ready this round" (tracked as a Round effect);
 *  - an attached "can't ready" Condition such as Frozen in Carbonite (SHD_193).
 *
 * Every path that readies a unit already in play must consult this; readying is otherwise
 * scattered across dozens of per-card cases with no shared gate.
 */
export function CanUnitReady(
  gs: GameState,
  unit: { playId: string; upgrades: Array<{ cardId: string }> },
): boolean {
  // Both are "this specific unit can't ready", keyed to its playId: SOR_186 exhausts a unit for
  // the round, HMW_121 Hijacked AT-ST holds ITSELF down for the next regroup. Round-scoped, and
  // executeRegroupReady readies before it clears Round effects, so the restriction still applies
  // on the regroup it was played for and is gone by the next one.
  if (gs.currentEffects.some(
    e => (e.cardId === "SOR_186_no_ready" || e.cardId === "HMW_121_no_ready" || e.cardId === "SEC_137_no_ready")
      && e.targetPlayId === unit.playId,
  )) {
    return false;
  }
  // SEC_037 Cantwell Arrestor Cruiser — can't ready while the Cruiser (value = its playId) is in play.
  if (gs.currentEffects.some(e => e.cardId === "SEC_037_no_ready" && e.targetPlayId === unit.playId
      && [...gs.player1.spaceArena, ...gs.player2.spaceArena, ...gs.player1.groundArena, ...gs.player2.groundArena]
        .some(u => u.playId === String(e.value)))) {
    return false;
  }
  // LOF_098 Leia Organa — "While this unit is in the space arena, she can't ready."
  const self = GetUnitByPlayId(gs, unit.playId);
  if (self?.cardId === "LOF_098" && UnitArenaOf(gs, unit.playId) === "Space" && !Unit.FromInterface(self).LostAbilities()) {
    return false;
  }
  return !unit.upgrades.some(u => CANT_READY_UPGRADES.includes(u.cardId));
}

/**
 * Readies a unit that is already in play, unless something forbids it (see CanUnitReady).
 * Returns true when the unit actually readied. Units *entering* play ready bypass this — they
 * are not being readied, they arrive ready.
 */
export function ReadyUnit(
  gs: GameState,
  unit: { playId: string; upgrades: Array<{ cardId: string }>; ready: boolean },
): boolean {
  if (!CanUnitReady(gs, unit)) return false;
  const wasReady = unit.ready;
  unit.ready = true;
  if (!wasReady) RexDC17sReact(gs, unit);
  if (!wasReady) QueueReadyTax(gs, unit);
  return true;
}

/** "When this unit readies: pay N. If you don't, exhaust it." */
const READY_TAX_UPGRADES: Record<string, number> = { JTL_192: 2, ASH_088: 3 };
export const READY_TAX = "READY_TAX";

/** One marker per taxing upgrade; asked about once the dispatcher next has the floor. */
function QueueReadyTax(gs: GameState, unit: { playId: string; upgrades: Array<{ cardId: string }> }): void {
  for (const upgrade of unit.upgrades) {
    const cost = READY_TAX_UPGRADES[upgrade.cardId];
    if (cost === undefined) continue;
    gs.currentEffects.push({ cardId: `${READY_TAX}|${upgrade.cardId}`, duration: "Permanent", affectedPlayer: 1, targetPlayId: unit.playId, value: cost });
  }
}

/** Readies the unit with this playId, if it is still in play and allowed to ready. */
export function ReadyUnitByPlayId(playId: string | undefined, player: PlayerId, fromCardId?: string): void {
  if (!playId) return;
  const unit = GetUnitsForPlayer(player).find(u => u.playId === playId);
  if (!unit) return;
  const game = GetGame();
  if (!game) {
    unit.ready = true;
    return;
  }
  if (!ReadyUnit(game.currentGameState, unit)) return;
  const prefix = fromCardId ? `${CardTitle(fromCardId)}: ` : "";
  game.gameLog.push(`${prefix}readied ${CardTitle(unit.cardId)}.`);
}

/**
 * "Ready a friendly <X> unit and deal N damage to it" — HMW_012 Poggle the Lesser, shared by his
 * leader Action and his deployed On Attack. The damage does not hinge on the ready: a unit that
 * can't ready still takes it. Friendly damage, so `player` is passed as the source (it reaches a
 * unit immune to ENEMY damage). The caller sweeps — the damage can be lethal.
 */
export function ReadyUnitThenDealDamage(gs: GameState, player: PlayerId, playId: string, amount: number, fromCardId: string): void {
  ReadyUnitByPlayId(playId, player, fromCardId);
  DealDamageToUnit(gs, fromCardId, playId, amount, GetGame()?.gameLog, player);
}

/** True when `captor` has at least one enemy non-leader unit in its arena to capture. */
export function CaptureVictimsExistFor(captor: UnitInterface): boolean {
  const game = GetGame();
  if (!game) return false;
  const arena = (CardArena(captor.cardId) ?? "Ground") as "Ground" | "Space";
  const enemy: PlayerId = captor.controller === 1 ? 2 : 1;
  const enemyState = enemy === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  const units = arena === "Ground" ? enemyState.groundArena : enemyState.spaceArena;
  return units.some(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(u));
}

/** The upgrade with this playId, wherever it is attached — a unit or a base — or null. */
export function FindUpgradeByPlayId(playId: string): CardInPlay | null {
  for (const unit of AllUnits()) {
    const upgrade = unit.upgrades.find(u => u.playId === playId);
    if (upgrade) return upgrade;
  }
  const gs = GetGame()?.currentGameState;
  if (!gs) return null;
  return [gs.player1.base, gs.player2.base]
    .flatMap(b => b.upgrades ?? [])
    .find(u => u.playId === playId) ?? null;
}

/**
 * Upgrade playIds `player` may legally target with a "defeat an upgrade" ability.
 *
 * "An upgrade" is unqualified, so it includes the Fortify upgrades on EITHER base. Pass `unitsOnly`
 * for text that narrows it to units ("attached to a unit", "a unit's upgrade").
 */
export function DefeatableUpgradePlayIds(player: PlayerId, opts: { unitsOnly?: boolean } = {}): string[] {
  const onUnits = AllUnits().flatMap(u =>
    u.upgrades
      .filter(upg => !(UpgradeImmuneToEnemyAbilities(upg.cardId) && u.controller !== player))
      .map(upg => upg.playId),
  );
  const gs = GetGame()?.currentGameState;
  if (opts.unitsOnly || !gs) return onUnits;
  const onBases = ([1, 2] as PlayerId[]).flatMap(basePlayer =>
    (GetPlayer(gs, basePlayer).base.upgrades ?? [])
      .filter(upg => !(UpgradeImmuneToEnemyAbilities(upg.cardId) && basePlayer !== player))
      .map(upg => upg.playId),
  );
  return [...onUnits, ...onBases];
}

/**
 * JTL_143 Devastator: "You assign all indirect damage you deal to opponents."
 * Normally the player *receiving* indirect damage chooses how to spread it; while this
 * player controls a Devastator, they assign the damage they deal instead.
 */
export function PlayerAssignsOwnIndirectDamage(player: PlayerId): boolean {
  return GetUnitsForPlayer(player).some(
    u => u.cardId === "JTL_143" && !Unit.FromInterface(u).LostAbilities(),
  );
}

/**
 * JTL_165 Hunting Aggressor: "Indirect damage you deal to opponents is increased by 1."
 * Only applies to damage aimed at an opponent — self-assigned indirect damage is unmodified.
 */
export function IndirectDamageBonus(sourcePlayer: PlayerId, targetPlayer: PlayerId): number {
  if (sourcePlayer === targetPlayer) return 0;
  return GetUnitsForPlayer(sourcePlayer).filter(
    u => u.cardId === "JTL_165" && !Unit.FromInterface(u).LostAbilities(),
  ).length;
}

/**
 * The single entry point for "deal N indirect damage to <targetPlayer>" (CR 8.35).
 *
 * Applies the amount modifiers once, here, so every card agrees on the number. When the target
 * controls no units there is nothing to divide the damage among — CR 8.35.1 says it is assigned
 * among "any number of their units or their base", so with no units it all lands on the base and
 * no prompt is shown.
 *
 * Returns the pending the victim (or, with Devastator/Targeting Computer, the dealer) must answer,
 * or `continuation` when the damage was applied outright.
 */
/** Phase marker: this player dealt indirect damage (JTL_138 Decimator of Dissidents reads it). */
export const INDIRECT_DEALT_THIS_PHASE = "INDIRECT_DEALT";

/** Records that `player` dealt indirect damage this phase — on every route, prompted or straight to base. */
export function RecordIndirectDealt(game: GameState, player: PlayerId): void {
  if (!game.currentEffects.some(e => e.cardId === INDIRECT_DEALT_THIS_PHASE && e.affectedPlayer === player))
    game.currentEffects.push({ cardId: INDIRECT_DEALT_THIS_PHASE, duration: "Phase", affectedPlayer: player });
}

export function buildIndirectDamage(
  sourceCardId: string,
  sourcePlayer: PlayerId,
  targetPlayer: PlayerId,
  amount: number,
  continuation: PendingResolution | null,
  sourcePlayId?: string,
  opts?: { drawIfBaseDamaged?: boolean; readyUnitIfBaseDamaged?: string; exhaustDamagedUnits?: boolean },
): PendingResolution | null {
  const gs = GetGameState();
  const total = amount + IndirectDamageBonus(sourcePlayer, targetPlayer);
  if (total <= 0) return continuation;

  const units = GetUnitsForPlayer(targetPlayer);
  if (units.length === 0) {
    DealDamageToBase(gs, targetPlayer, total, sourcePlayer);
    RecordIndirectDealt(gs, sourcePlayer);
    if (opts?.drawIfBaseDamaged) DrawCardForPlayer(gs, GetGame()?.gameLog ?? [], sourcePlayer);
    if (opts?.readyUnitIfBaseDamaged) {
      const unit = GetUnitByPlayId(gs, opts.readyUnitIfBaseDamaged);
      if (unit) ReadyUnit(gs, unit);
    }
    GetGame()?.gameLog.push(
      `${CardTitle(sourceCardId)}: ${total} indirect damage — Player ${targetPlayer} has no units, so it all hits their base.`,
    );
    return continuation;
  }

  return {
    type: "indirect-damage",
    cardId: sourceCardId,
    sourcePlayer,
    targetPlayer,
    totalDamage: total,
    eligibleUnitPlayIds: units.map(u => u.playId),
    sourcePlayId,
    ...(opts?.drawIfBaseDamaged ? { drawIfBaseDamaged: true } : {}),
    ...(opts?.readyUnitIfBaseDamaged ? { readyUnitIfBaseDamaged: opts.readyUnitIfBaseDamaged } : {}),
    ...(opts?.exhaustDamagedUnits ? { exhaustDamagedUnits: true } : {}),
    continuation,
  } as PendingResolution;
}

/**
 * JTL_171 Targeting Computer: attached unit gains "You assign all indirect damage dealt by this
 * unit." Per-unit, unlike Devastator's player-wide version.
 */
export function UnitAssignsOwnIndirectDamage(playId: string | undefined, player: PlayerId): boolean {
  if (!playId) return false;
  const unit = GetUnitInPlay(playId, player);
  if (!unit || unit.LostAbilities()) return false;
  return unit.upgrades.some(u => u.cardId === "JTL_171");
}

export function LeaderCanDeployAsPilot(cardId: string): boolean {
  switch(cardId) {
    case "JTL_001"://Asajj Ventress
    case "JTL_003"://Lando Calrissian
    case "JTL_006"://Darth Vader
    case "JTL_008"://Wedge Antilles
    case "JTL_009"://Boba Fett
    case "JTL_011"://Major Vonreg
    case "JTL_012"://Luke Skywalker
    case "JTL_015"://Rio Durant
    case "JTL_017"://Han Solo
    case "JTL_018"://Kazuda Xiono
      return true;
    default: return false;
  }
}

/**
 * Cards with a "When you draw this card during the action phase" ability. Queued from the single
 * draw chokepoint below rather than checked at each of the many call sites.
 */
const WHEN_DRAWN_CARDS = new Set(["LOF_148"]); // Rey — With Palpatine's Power

/**
 * Queues a "when you draw this card" trigger. Called from EVERY route a card can travel from
 * deck to hand — DrawCardForPlayer is the obvious one, but a deck search that draws (Recruit
 * SOR_123, Grand Moff Tarkin…) pushes to hand directly and would otherwise miss the trigger.
 */
export function QueueWhenDrawnTrigger(gs: GameState, player: PlayerId, cardId: string): void {
  // "During the action phase" — the regroup draw must not trigger it.
  if (gs.gamePhase !== "ActionPhase" || !WHEN_DRAWN_CARDS.has(cardId)) return;
  gs.triggerBag.push({
    triggerType: "when-card-drawn",
    cardId,
    fromPlayer: player,
    nested: true,
  });
}

/** Cards with a "When this card is discarded from your hand or deck" reaction. */
const WHEN_DISCARDED_CARDS = new Set(["LAW_206"]); // That's a Rock

/**
 * "For this phase, `player` may play the card `discardPlayId` from their discard pile" — the grant
 * SHD_053 Second Chance and SHD_115 Cobb Vanth create. Read by DiscardPlayPermission; the whole
 * list goes when roundState is rebuilt, and a grant is used up when the card is played.
 */
export function GrantPlayFromDiscardThisPhase(
  gs: GameState,
  player: PlayerId,
  discardPlayId: string,
  free: boolean,
  source: string,
  discount?: number,
  /** The card is in its OWNER's discard pile even when that is not `player`'s (JTL_221). */
  fromOwnerDiscard = false,
  ignoreAspect = false,
): void {
  gs.roundState.discardPlayGrants.push({
    player, playId: discardPlayId, free, source,
    ...(ignoreAspect ? { ignoreAspect: true } : {}),
    ...(discount ? { discount } : {}),
    ...(fromOwnerDiscard ? { fromOwnerDiscard: true } : {}),
  });
}

/**
 * HMW_122 Boga — the "choose a non-vehicle unit in your discard pile not named Boga" prompt. The
 * answer (handled where return-from-discard choices are) grants a play from the discard for 1
 * less this phase. Null when no unit qualifies, so nothing is asked.
 */
export function BogaDiscardPick(player: PlayerId): ReturnFromDiscardPending | null {
  const game = GetGame();
  if (!game) return null;
  const eligible = GetPlayer(game.currentGameState, player).discard
    .filter(c => CardType(c.cardId) === "Unit" && !IsVehicleUnitCard(c.cardId, player) && CardTitle(c.cardId) !== "Boga")
    .map(c => c.playId);
  if (eligible.length === 0) return null;
  return { type: "return-from-discard", cardId: "HMW_122", player, maxCount: 1, eligiblePlayIds: eligible, continuation: null };
}

/**
 * Records a discard from a player's HAND or DECK and queues its "when this card is discarded from
 * your hand or deck" trigger. Call from EVERY site that moves a card from a player's HAND or DECK
 * to the discard pile — hand-discard pendings, random discards, deck mills, reveal-then-discard
 * flows — passing the new discard entry's playId. Do NOT call it for a played event finishing
 * resolution or for defeated units/upgrades/resources: those are not discards from hand or deck.
 *
 * The record (roundState.cardsDiscardedThisPhase) is what SHD_135 Kylo's TIE Silencer reads.
 */
/**
 * SEC_016 Padmé Amidala — "When you reveal or discard 1 or more cards from your hand". Queued by
 * RevealFromHand and by every hand discard (QueueWhenDiscardedTrigger). `owner` is whose hand the
 * cards came from, whoever's effect it was. "1 or more" is one batch: while an offer for that
 * player is still waiting in the bag, a further reveal or discard joins it instead of adding another.
 */
function QueueHandRevealedOrDiscardedReaction(gs: GameState, owner: PlayerId): void {
  if (GetPlayer(gs, owner).leader.cardId !== "SEC_016") return;
  if (gs.triggerBag.some(t => t.triggerType === "hand-revealed-or-discarded" && t.fromPlayer === owner)) return;
  gs.triggerBag.push({ triggerType: "hand-revealed-or-discarded", cardId: "SEC_016", fromPlayer: owner, nested: true });
}

/**
 * THE call for "`owner` revealed 1 or more cards from their hand" — every disclose, every "reveal a
 * card from your hand", and every "reveals their hand". `sourceCardId` is the ability doing it; a
 * guard test checks every implemented reveal card passes through here.
 */
export function RevealFromHand(gs: GameState, owner: PlayerId, sourceCardId: string): void {
  void sourceCardId;
  QueueHandRevealedOrDiscardedReaction(gs, owner);
}

export function QueueWhenDiscardedTrigger(
  gs: GameState,
  owner: PlayerId,
  cardId: string,
  discardPlayId: string,
  from: "Hand" | "Deck",
): void {
  gs.roundState.cardsDiscardedThisPhase.push({ player: owner, cardId, playId: discardPlayId, from });
  if (from === "Hand") QueueHandRevealedOrDiscardedReaction(gs, owner);
  // IC27_063 Kylo's TIE Silencer — "When this unit is discarded from your HAND: For this phase, you
  // may play it from your discard pile (paying its cost)." No choice is made now (the "may" is the
  // later play), so the grant is written here rather than queued; a mill from the deck doesn't count.
  if (from === "Hand" && cardId === "IC27_063") {
    GrantPlayFromDiscardThisPhase(gs, owner, discardPlayId, false, "IC27_063");
  }
  // LAW_176 Sebulba's Podracer — "When you discard a card from your deck: You may ready this unit. Once each round."
  if (from === "Deck") {
    for (const u of GetUnitsForPlayer(owner)) {
      if (u.cardId === "LAW_176" && !u.ready && !Unit.FromInterface(u).LostAbilities()) {
        gs.triggerBag.push({ triggerType: "when-discarded", cardId: "LAW_176", fromPlayer: owner, playId: u.playId, nested: true });
      }
    }
  }
  if (!WHEN_DISCARDED_CARDS.has(cardId)) return;
  gs.triggerBag.push({
    triggerType: "when-discarded",
    cardId,
    fromPlayer: owner,
    nested: true,
  });
}

/**
 * Records that `player` drew a card this phase. Called from EVERY route that puts a card into
 * hand off the deck, not just DrawCardForPlayer — the deck-search "draw" path bypasses that
 * function entirely, and a card counting draws would silently under-count without this.
 */
export function MarkCardDrawn(gs: GameState, player: PlayerId, count = 1): void {
  gs.roundState.cardsDrawnThisPhase[player] += count;
}

/** How many cards `player` has drawn this phase. */
export function CardsDrawnThisPhase(player: PlayerId): number {
  const gs = GetGameState();
  return gs.roundState.cardsDrawnThisPhase[player] ?? 0;
}

/**
 * Draws ONE card as its own draw event. Every effect that says "draw a card" comes through here;
 * an effect that draws more than one goes through DrawCardsForPlayer instead, so that its draw is
 * one event (see there).
 */
export function DrawCardForPlayer(gs: GameState, log: string[], player: PlayerId): void {
  if (MoveTopCardToHand(gs, log, player)) QueueOpponentDrewReaction(gs, player);
  else DrawEmptyDeckPenalty(gs, log, player, 1);
}

/**
 * Puts the top card of `player`'s deck into their hand with the per-CARD draw bookkeeping (the
 * draw count and "when you draw this card"). False when the deck is empty and nothing moved.
 *
 * Not a draw EVENT on its own: the per-event reactions (QueueOpponentDrewReaction) are queued by
 * the caller, once however many cards the event drew.
 */
function MoveTopCardToHand(gs: GameState, log: string[], player: PlayerId): boolean {
  const p = player === 1 ? gs.player1 : gs.player2;
  if (p.deck.length === 0) return false;
  const drawn = p.deck.pop()!;
  p.hand.push(drawn);
  MarkCardDrawn(gs, player);
  log.push(`Player ${player} drew a card.`);
  // Queued rather than returned: draws have many callers, none of which can handle a pending,
  // so the trigger bag carries it to the end of the current dispatch.
  QueueWhenDrawnTrigger(gs, player, drawn.cardId);
  return true;
}

/**
 * Draws `count` cards as ONE event.
 *
 * The instancing matters: drawing 2 from an empty deck is a single instance of 6 damage, not two
 * of 3. HMW_081 Alliance Shield Generator triggers on "5 or more damage" in one instance, so
 * looping DrawCardForPlayer would slip a 6 past it as 3 + 3. The regroup draw already got this
 * right by computing its penalty once; every card effect that draws more than one card must go
 * through here for the same reason. "When an opponent draws 1 or more cards" (HMW_169) is likewise
 * one trigger for the whole event.
 */
export function DrawCardsForPlayer(gs: GameState, log: string[], player: PlayerId, count: number): void {
  const p = player === 1 ? gs.player1 : gs.player2;
  const drawn = Math.min(count, p.deck.length);
  for (let i = 0; i < drawn; i++) MoveTopCardToHand(gs, log, player);
  if (drawn > 0) QueueOpponentDrewReaction(gs, player);
  if (drawn < count) DrawEmptyDeckPenalty(gs, log, player, count - drawn);
}

/** Units with "When an opponent draws 1 or more cards during the action phase: …". */
const OPPONENT_DREW_UNITS = new Set([
  "HMW_169", // Crosshair (I've Changed) — deal 2 damage to their base
  "JTL_111", // Seasoned Fleet Admiral — may give an Experience token to a unit
]);

/**
 * Queues the "when an opponent draws 1 or more cards during the action phase" reactions of the
 * units `drawingPlayer`'s opponent controls. Call ONCE PER DRAW EVENT, and only when at least one
 * card was actually drawn — an empty-deck draw moves nothing. DrawCardForPlayer and
 * DrawCardsForPlayer call it themselves; a route that puts deck cards into hand some other way
 * (the deck-search "draw") must call it too.
 */
export function QueueOpponentDrewReaction(gs: GameState, drawingPlayer: PlayerId): void {
  QueueOwnDrawReaction(gs, drawingPlayer);
  // "During the action phase" — the regroup draw must not trigger it.
  if (gs.gamePhase !== "ActionPhase") return;
  // SEC_159 Chairman Papanoida — "When a player draws 1 or more cards during the action phase".
  for (const u of [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]) {
    if (u.cardId !== "SEC_159" || Unit.FromInterface(u).LostAbilities()) continue;
    gs.triggerBag.push({ triggerType: "you-drew", cardId: u.cardId, fromPlayer: u.controller as PlayerId, playId: u.playId, nested: true });
  }
  // "When YOU draw 1 or more cards during the action phase" — LAW_052 The Mandalorian. One trigger
  // per draw event, however many cards it drew, so it is queued here with the opponent's reactions.
  for (const u of GetUnitsForPlayer(drawingPlayer)) {
    if (u.cardId !== "LAW_052" || Unit.FromInterface(u).LostAbilities()) continue;
    gs.triggerBag.push({ triggerType: "you-drew", cardId: u.cardId, fromPlayer: drawingPlayer, playId: u.playId, nested: true });
  }
  const reactor: PlayerId = drawingPlayer === 1 ? 2 : 1;
  for (const u of GetUnitsForPlayer(reactor)) {
    if (!OPPONENT_DREW_UNITS.has(u.cardId) || Unit.FromInterface(u).LostAbilities()) continue;
    gs.triggerBag.push({
      triggerType: "opponent-drew",
      cardId: u.cardId,
      fromPlayer: reactor,
      playId: u.playId,
      nested: true,
    });
  }
}

/** ASH_169 Axe Woves — "When you draw 1 or more cards": every phase, the regroup draw included. */
export function QueueOwnDrawReaction(gs: GameState, drawingPlayer: PlayerId): void {
  for (const u of GetUnitsForPlayer(drawingPlayer)) {
    if (u.cardId !== "ASH_169" || Unit.FromInterface(u).LostAbilities()) continue;
    gs.triggerBag.push({ triggerType: "you-drew", cardId: u.cardId, fromPlayer: drawingPlayer, playId: u.playId, nested: true });
  }
}

/**
 * The base damage for cards that could not be drawn — 3 each, dealt as a SINGLE instance.
 *
 * Routed through DealDamageToBase rather than incrementing base.damage: a direct write bypasses
 * HMW_081's prevention, ASH_070's per-instance cap and the damage bookkeeping alike.
 */
function DrawEmptyDeckPenalty(gs: GameState, log: string[], player: PlayerId, missing: number): void {
  const amount = missing * 3;
  DealDamageToBase(gs, player, amount);
  log.push(`Player ${player} drew from an empty deck — ${amount} damage to their base.`);
}

export function FisherYatesShuffle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

/**
 * Constant "this unit can't attack" restrictions (CR: declaring an attack is illegal).
 * A unit that has lost its abilities also loses the restriction — "can't attack" is itself
 * an ability, so silencing the unit frees it to attack.
 */
/** A card in hand that is a Vehicle unit — for "play a Vehicle unit from your hand" abilities. */
export function IsVehicleUnitCard(cardId: string, player: PlayerId): boolean {
  return CardType(cardId) === "Unit" && TraitContains(cardId, "Vehicle", player);
}

/** Ready friendly Fighter units able to attack — for "Attack with a Fighter unit" abilities. */
export function FightersReadyToAttack(player: PlayerId): UnitInterface[] {
  return GetUnitsForPlayer(player, true)
    .filter(u => CanUnitAttack(u) && TraitContains(u.cardId, "Fighter", player, u.playId));
}

/** TWI_039 Malevolence — Phase marker on the unit that can't attack. */
export const MALEVOLENCE_NO_ATTACK = "TWI_039_no_attack";

export function CanUnitAttack(unit: UnitInterface): boolean {
  // TWI_039 Malevolence — "It can't attack for this phase." An effect, so it holds even if the unit
  // later loses its abilities.
  if (GetGame()?.currentGameState.currentEffects.some(e => (e.cardId === MALEVOLENCE_NO_ATTACK || e.cardId === "TS26_31_no_attack") && e.targetPlayId === unit.playId)) return false;
  const asUnit = Unit.FromInterface(unit);
  if (asUnit.LostAbilities()) return true;

  switch (unit.cardId) {
    case "LOF_063": //Oggdo Bogdo — "can't attack unless it's damaged"
      return asUnit.IsDamaged();
    case "LOF_044": //Loth-Wolf — "This unit can't attack."
    case "JTL_059": //Corporate Defense Shuttle — "This unit can't attack."
      return false;
    default:
      return true;
  }
}

/**
 * How many "On Attack" abilities `unit` has right now (JTL_174 Hotshot Maneuver): its printed one,
 * one per upgrade granting one (a conditional grant counts only while its condition holds), and one
 * per effect granting one. A "When Played/On Attack" ability is one On Attack. Keywords (Raid,
 * Saboteur, …) are not On Attack abilities.
 */
export function CountOnAttackAbilities(unit: UnitInterface): number {
  if (Unit.FromInterface(unit).LostAbilities()) return 0;
  let count = HasOnAttack(unit.cardId, unit.controller) ? 1 : 0; // no playId: printed ability only
  count += unit.upgrades.filter(u => UpgradeGrantsOnAttack(u.cardId, u.controller, u.playId)).length;
  count += GetCurrentEffectsForPlayer(unit.controller)
    .filter(e => (!e.targetPlayId || e.targetPlayId === unit.playId) && EffectGrantsOnAttack(e.cardId))
    .length;
  return count;
}

/** SEC_185 Screeching TIE Fighter — the unit "loses its keywords (and can't gain keywords) for this phase". */
export const KEYWORDS_REMOVED = "SEC_185_no_keywords";
export function KeywordsRemoved(playId: string | undefined): boolean {
  if (!playId) return false;
  return GetGame()?.currentGameState.currentEffects.some(e => e.cardId === KEYWORDS_REMOVED && e.targetPlayId === playId) ?? false;
}

export function HasOnAttack(cardId: string, player?: PlayerId, playId?: string): boolean {
  if (player && playId) {
    const unit = GetUnitInPlay(playId, player);
    if (unit) {
      if (unit.LostAbilities()) return false;
      //current effects that grant on-attack abilities
      for(const currentEffect of GetCurrentEffectsForPlayer(unit.controller)) {
        if (currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) continue;

        if (EffectGrantsOnAttack(currentEffect.cardId)) {
          return true;
        }
      }

      //upgrades that grant on-attack abilities
      for(const upgrade of unit.upgrades) {
        if(UpgradeGrantsOnAttack(upgrade.cardId, player, upgrade.playId)) {
          return true;
        }
      }

      //Support: the attacker gained the supporting unit's On Attack ability for this attack.
      const supported = SupportGrantedCardId(playId, player);
      if (supported && HasOnAttack(supported)) return true;
    }
  }

  // TWI_165 Kit Fisto — "Coordinate — On Attack: ..." The On Attack exists only while Coordinate
  // is active (3+ friendly units), so it is gated here rather than listed as innate below.
  if (cardId === "TWI_165") return player !== undefined && IsCoordinateActive(player);

  //cards with innate on-attack abilities
  switch (cardId) {
    case "TS26_29": // Ziton Moj
    case "TS26_75": // Jango Fett
    case "TS26_49": // Separatist Council
    case "TWI_185": // Ziro the Hutt
    case "SEC_185": // Screeching TIE Fighter
    case "TWI_202": // Jar Jar Binks (Foolish Gungan)
    case "TS26_43": // Wartime Refugee
    case "TS26_66": // Wartime Pirate
    case "LAW_104": // Bodhi Rook
    case "LAW_192": // Bracca Shipbreaker
    case "LAW_197": // Shifty Suspects
    case "LAW_258": // Criminal Contact
    case "IBH_011": // R2-D2
    case "IBH_049": // R2-D2
    case "LAW_155": // Getaway Freighter
    case "SEC_115": // Taylander Shuttle
    case "LAW_236": // Bix Caleen
    case "LOF_046": // Ezra Bridger
    case "LOF_258": // Peli Motto
    case "SEC_142": // Fulminatrix
    case "SEC_198": // Bail Organa
    case "LAW_228": // Canyon Frontrunner
    case "SEC_162": // Crosshair
    case "SEC_208": // Hunter
    case "SEC_248": // B2EMO
    case "SHD_246": // Grey Squadron Y-Wing
    case "LOF_065": // Watto
    case "LOF_184": // Second Sister
    case "SEC_190": // Soulless One
    case "SEC_219": // Ebon Hawk
    case "TWI_151": // Resolute
    case "TWI_179": // Soulless One
    case "TWI_195": // Sabine Wren
    case "TWI_234": // The Invisible Hand
    case "LOF_106": // Acclamator Assault Ship
    case "LOF_144": // Jedi Starfighter
    case "LOF_160": // Merrin
    case "LOF_163": // Quinlan Vos
    case "LOF_165": // Asajj Ventress
    case "LOF_170": // Bendu
    case "SEC_137": // Dryden Vos
    case "SEC_164": // Warrior of Clan Ordo
    case "SEC_045": // Senator Chuchi — another friendly Official unit gains Restore 2
    case "SEC_171": // Punishing One — may deal 1 damage to a unit
    case "SOR_238": //C-3PO — On Attack: choose a number, look at the top card
    case "IC27_188": // reprint of SOR_238
    case "IC27_020": // reprint of IBH_060
    case "IC27_161": // reprint of IBH_010
    case "IC27_186": // reprint of SOR_236
    case "IC27_191": // reprint of LOF_250
    case "ASH_006": //Sabine Wren (deployed) — On Attack: next unit you play gains Shielded
    case "ASH_011": //Cad Bane (deployed) — On Attack: may deal 1 to a unit with 2+ remaining HP
    case "ASH_015": //Emperor Palpatine (deployed) — On Attack: may buff another exhausted unit
    case "ASH_010": //Bo-Katan Kryze (deployed) — On Attack: create a Mandalorian token
    case "ASH_127": //The Twins — On Attack: may give another friendly unit Sentinel
    case "IC27_024": //Grand Admiral Thrawn — On Attack: may give another friendly unit Experience + Sentinel
    case "IC27_081": //Mace Windu (Dropping By) — On Attack: give an Experience token to this unit
    case "IC27_084": //Negotiator — On Attack: resource the top card, may return a friendly resource
    case "IC27_106": //Kylo Ren (Relentless) — On Attack: first attack this phase readies him
    case "IC27_113": //Ezra Bridger (Down With the Freedom) — On Attack: another friendly Heroism unit gains Raid 2
    case "IC27_126": //Saw Gerrera (For the Cause) — On Attack: may double another friendly unit's power
    case "IC27_145": //Poggle the Lesser (Secret Designs) — On Attack: may pay 1 + discard; next card 3 less
    case "IC27_151": //R2-D2 (The First Protagonist) — On Attack: choose one of three
    case "IC27_187": //Jar Jar Binks — On Attack: discard top of deck; cost 6+ gives +4/+0
    case "IC27_001": //Darth Vader (deployed) — On Attack: may defeat another friendly unit to draw + heal 2
    case "IC27_007": //Asajj Ventress (deployed) — On Attack: may ready a resource
    case "IC27_008": //Princess Leia (deployed) — On Attack: draw, then a hand card to top/bottom of deck
    case "LAW_006": //Vel Sartha (deployed) — On Attack: may give an Experience token; opponent gets a Credit
    case "LAW_012": //Sebulba (deployed) — On Attack: discard a card from your deck
    case "HMW_188": //Giant Gorax — On Attack: with an Endor base, the opponent chooses their loss
    case "LOF_204": //Zuckuss — On Attack: name a card, then discard the top of the defender's deck
    case "IC27_049": //Dexter Jettster — On Attack: pay 1, look at 3 and reorder
    case "LAW_016": //The Client (deployed) — On Attack: exhaust an enemy if you created a token
    case "LAW_216": //Jabba's Rancor — On Attack: the opponent picks a unit you may deal 7 to
    case "SEC_133": //Syril Karn — On Attack: disclose, discard or 2 damage
    case "SEC_218": //Cikatro Vizago — On Attack: draw the revealed card unless the opponent pays 1
    case "SEC_220": //Hired Slicer — On Attack: reveal 2, may exhaust a unit sharing a Trait
    case "LAW_152": //C-3PO — On Attack: XP to a non-leader unit sharing a Trait with your leader
    case "HMW_041": //Keeper of Skara Nal — On Attack: discard 2 Keepers for +15/+0 and Overwhelm
    case "SHD_088": //Ephant Mon — On Attack: a friendly unit captures a unit that attacked your base
    case "LOF_068": //Luthen Rael — On Attack: search 5 for an Item upgrade
    case "LAW_194": //Doctor Aphra — On Attack: discard 3, may return an Underworld card
    case "LAW_237": //Qui-Gon Jinn — On Attack: look at 3, may discard 1
    case "TS26_38": //Dooku's Solar Sailer — On Attack: XP to a Separatist if a base was healed
    case "LAW_017": //Han Solo (deployed) — On Attack: defeat any number of friendly tokens for damage
    case "TS26_01": //Count Dooku (deployed) — On Attack: create 2 Battle Droid tokens
    case "TS26_03": //Maul (deployed) — On Attack: Experience + 1 damage to a unit with more keywords than XP
    case "TS26_06": //Rex (deployed) — On Attack: may ready an exhausted enemy unit; next event 2 less
    case "TS26_02": //Anakin Skywalker (deployed) — On Attack: Shield to another friendly unit that entered play
    case "LAW_005": //Jyn Erso (deployed) — On Attack: if a friendly Rebel was defeated, search 3 and draw one
    case "TWI_034": //General Grievous (Trophy Collector) — On Attack: 4+ Lightsabers, defeat 4 enemy units
    case "TWI_048": //Obi-Wan's Aethersprite — On Attack: 1 to self, 2 to another space unit
    case "TWI_154": //Mister Bones — On Attack: with an empty hand, may deal 3 to a ground unit
    case "TWI_147": //Anakin Skywalker (Maverick Mentor) — Coordinate-gated On Attack draw
    case "TWI_063": //Vulture Interceptor Wing — On Attack: give an enemy unit -1/-1
    case "TWI_084": //Kraken — On Attack: buff each friendly token unit
    case "ASH_133": //Trask Walker — On Attack: recur a unit from your discard
    case "SEC_011": //Governor Pryce (deployed) — On Attack: create a Spy token
    case "SEC_204": //Blue Ace — On Attack: ready an exhausted enemy unit
    case "SEC_197": //Furtive Handmaiden — On Attack: may discard a card from hand; if you do, draw
    case "LAW_101": //Lawbringer — On Attack: choose an aspect, give enemy units with it –2/–2
    case "SOR_017": //Han Solo (deployed) — On Attack: resource the top card of your deck (ready), then defeat a resource next action phase
    case "SHD_009": //Hunter (deployed) — On Attack: may reveal a resource; if it shares a name with a friendly unique unit, swap it for the top of your deck
    case "SEC_015": //C-3PO (deployed) — On Attack: if you control another exhausted unit, may exhaust a unit
    case "LAW_051": //Beilert Valance — On Attack: draw, then may deal damage equal to draws
    case "LAW_048": //Chio Fain — On Attack: may have both players each draw a card
    case "LOF_037": //Darth Vader — On Attack: defeat an enemy unit with a Shield token on it
    case "ASH_009": //Ahsoka Tano (deployed) — On Attack: may give a weaker unit +2/+0 this phase
    case "ASH_014": //The Mandalorian (deployed) — On Attack: may draw a card with the initiative
    case "ASH_059": //Leia Organa (ASH) — On Attack: may self-damage to heal your base
    case "ASH_072": //Doctor Pershing — On Attack: draw a card if it has 3+ remaining HP
    case "ASH_099": //Gozanti Assault Carrier — On Attack: gains Sentinel for this phase
    case "TWI_187": //Cad Bane (Hostage Taker) — On Attack: the DEFENDER may rescue
    case "LAW_115": // reprint of SHD_057
    case "SHD_057": //Rickety Quadjumper — On Attack: may reveal top card, conditional Experience
    case "JTL_200": //Shuttle Tydirium (Fly Casual) — On Attack: discard the top card; odd cost: may give an XP token
    case "JTL_238": //Sith Trooper — On Attack: +1/+0 per damaged unit the defender controls
    case "LAW_062": //Defiant Hammerhead — On Attack: may get +4/+0, then defeat itself after the attack
    case "LAW_087": //Jango Fett (Wily Mercenary) — On Attack: if upgraded, exhaust an enemy unit
    case "IC27_137": // reprint of SHD_183
    case "SHD_183": //Kintan Intimidator — On Attack: exhaust the defender
    case "SHD_199": //Coruscant Dissident — On Attack: may ready a resource
    case "HMW_209": //Corona Squadron X-Wing — same On Attack as SHD_199
    case "HMW_061": //Director Krennic (The Work Has Stalled) — On Attack: draw if your base is upgraded
    case "HMW_064": //Scorch — On Attack: may deal 1 damage to an upgraded unit
    case "HMW_210": //Sol — On Attack: gains Sentinel for this phase
    case "TWI_015": //General Grievous (deployed) — On Attack: may give a Droid unit +1/+0 and Sentinel
    case "ASH_156": //R5-D4 — On Attack: defeat all upgrades on the defending unit
    case "ASH_168": //Migs Mayfeld — On Attack: deal 1 (2 if upgraded) damage to the defending unit
    case "ASH_203": //Mando's N-1 Starfighter — On Attack: may exhaust your leader for +2/+0
    case "ASH_209": //Ezra Bridger — On Attack: if upgraded, may give a unit –3/–0 this phase
    case "ASH_253": //Yellow Aces Bomber — On Attack: if upgraded, deal 2 damage to a base
    case "ASH_179": //Boba Fett's Rancor — On Attack: may deal 1 damage to a base for every 5 damage on your base
    case "ASH_196": //Gorian Shard's Corsair — On Attack: may deal 2 damage to a unit
    case "ASH_189": //Emperor's Messenger — On Attack: Ready a resource.
    case "LAW_057": //Benthic "Two Tubes" — On Attack: 1 damage to an enemy ground unit
    case "LOF_135": //Scythe — On Attack: may give another friendly Inquisitor +2/+0 this phase
    case "LOF_129": //Acolyte of the Beyond — On Attack: the Force is with you
    case "LAW_011": //Darth Vader (deployed) — On Attack: discard any number, deal that much damage
    case "TWI_246": //Tranquility — On Attack: next 3 Republic cards this phase cost 1 less
    case "TWI_203": //Chancellor Palpatine (Wartime Chancellor) — On Attack: create a Clone Trooper if a unit left play
    case "HMW_063": //Rho Medical Shuttle — On Attack: may heal 1 from another unit or base
    case "IC27_179": //Morgan Elsbeth (Tales Based on Truths) — On Attack: reveal the top card; 6+ cost draws it, else discard
    case "JTL_219": //Rafa Martez — On Attack: 1 damage to a friendly unit, ready a resource
    case "HMW_244": //Separatist Harbinger — On Attack: the opponent chooses a unit or base; may deal 2 to it
    case "HMW_108": //The First Legion — On Attack: name a trait, enemy cards lose it this phase
    case "TWI_003": //Obi-Wan Kenobi (deployed) — On Attack: heal 1 from a unit; if you do, 1 damage to a different unit
    case "TWI_035": //Morgan Elsbeth — On Attack: may defeat another friendly unit → draw
    case "TWI_038": //Providence Destroyer — On Attack: an enemy space unit –2/–2 this phase
    case "TWI_046": //Captain Typho — On Attack: a unit gains Sentinel this phase
    case "TWI_066": //Multi-Troop Transport — On Attack: create a Battle Droid
    case "TWI_134": //Asajj Ventress — On Attack: +3/+0 this phase if another Separatist attacked
    case "TWI_150": //Saw Gerrera — On Attack: with 15+ base damage, 1 to each enemy ground unit
    case "TWI_183": //Rush Clovis — On Attack: Battle Droid if the defender has no ready resources
    case "TWI_198": //Enfys Nest (Champion of Justice) — On Attack: may bounce a weaker enemy non-leader
    case "JTL_007": //Admiral Holdo (deployed) — On Attack: may give another Resistance unit +2/+2
    case "HMW_182": //Arena Nexu — On Attack: may deal 3 to a friendly Creature and ready, once each round
    case "HMW_185": //Ty Yorrick — On Attack: may deal 1 damage to a Creature unit
    case "SEC_031": //Nute Gunray — On Attack: may give another friendly Official Sentinel
    case "SEC_225": //Synara San (Harboring a Secret) — On Attack: ready a resource per friendly unit
    case "LAW_086": //The Stranger — while attacking, may have the defender deal combat damage first
    case "JTL_090": //Executor — On Attack: create 3 TIE Fighters
    case "JTL_098": //Snap Wexley — On Attack: next Resistance card costs 1 less
    case "IC27_132": // reprint of JTL_168
    case "JTL_168": //Insurgent Saboteurs — On Attack: may defeat an upgrade
    case "JTL_187": //Bossk (Hunt By Instinct) — On Attack: exhaust the defender, 1 damage to it
    case "LOF_008": //Obi-Wan Kenobi (deployed) — On Attack: may XP another unit without one
    case "LOF_010": //Third Sister (deployed) — On Attack: the next unit you play gains Hidden
    case "SHD_045": //Rose Tico — On Attack: may defeat a friendly Shield → 2 XP to that unit
    case "SHD_048": //Gentle Giant — On Attack: may heal another unit by this unit's damage
    case "SHD_090": //Maul (Shadow Collective Visionary) — On Attack: may redirect combat damage to an Underworld unit
    case "SHD_097": //Freetown Backup — On Attack: another friendly unit +2/+2 this phase
    case "SHD_103": //General Rieekan — On Attack: XP to a Sentinel friendly unit, else Sentinel this phase
    case "SHD_118": //Kihraxz Heavy Fighter — On Attack: may exhaust another friendly unit → +3/+0
    case "SHD_151": //Valiant Assault Ship — On Attack: +2/+0 if the defender controls more resources
    case "SHD_171": //Covetous Rivals — On Attack: may deal 2 to a unit with a Bounty
    case "SHD_191": //Xanadu Blood — On Attack: may bounce a friendly Underworld unit → exhaust an enemy
    case "SHD_201": //Principled Outlaw — On Attack: may exhaust a ground unit
    case "SHD_203": //Zorii Bliss — On Attack: draw; discard at regroup start
    case "SHD_216": //Chain Code Collector — On Attack: a Bounty defender gets –4/–0
    case "SHD_220": //Fennec Shand (Loyal Sharpshooter) — On Attack: 1 damage per distinct discard cost
    case "SOR_185": //Chimaera (Flagship) — On Attack: name a card; the opponent discards one with that name
    case "SHD_041": //Kuiil — On Attack: discard the top card; return it if it shares a base aspect
    case "SHD_032": //Lom Pyke — On Attack: may Shield an enemy unit; if so, Shield a friendly unit
    case "SOR_160": //Wolffe — On Attack: bases can't be healed this phase
    case "SOR_156": //Benthic 'Two Tubes' — On Attack: another friendly Aggression unit gains Raid 2 this phase
    case "SEC_014": //Sly Moore (deployed) — On Attack: may deal 2 damage to an exhausted unit
    case "LOF_006": //Supreme Leader Snoke (deployed) — On Attack: XP to the most powerful friendly Villainy unit
    case "JTL_016": //Admiral Ackbar (deployed) — On Attack: may exhaust a unit → its controller creates an X-Wing
    case "HMW_077": //Boss Nass — On Attack: may swap a Gungan's Shield onto a new Beast
    case "HMW_057": //Boss Lyonie — On Attack: may copy a token upgrade from another unit
    case "HMW_065": //Clone of the Zillo Beast — On Attack: may give a Weakness token to a unit
    case "HMW_003": //Doctor Hemlock (deployed) — On Attack: may give a Weakness token to a unit
    case "HMW_012": //Poggle the Lesser (deployed) — On Attack: may ready a friendly Creature and deal 1 to it
    case "HMW_015": //Bossk (deployed) — On Attack: may deal 2 damage to a unit with a token upgrade
    case "HMW_010": //Tarfful (deployed) — On Attack: may pay 1 to create a Beast token
    case "HMW_261": //Ben Kenobi (Don't Be Afraid) — On Attack: may heal 3 from another unit
    case "IC27_014": //Dryden Vos — On Attack: may deal 1 to a friendly unit, XP if it survives
    case "IC27_031": //BB-8 — On Attack: heal 1 from a friendly unit, then 1 damage to an enemy unit
    case "IC27_035": //Yoda — On Attack: may prevent all combat damage to and from an enemy unit this phase
    case "IC27_040": //Rose Tico — On Attack: may Shield another Resistance unit
    case "IC27_062": //Admiral Motti — On Attack: XP to each other friendly Imperial unit
    case "IC27_102": //Third Sister (Reckless) — On Attack: 1 damage to a friendly ground unit and 1 to an enemy ground unit
    case "IC27_104": //The Inquisitor's TIE — On Attack: each player with 4+ cards in hand discards one
    case "IC27_159": //Princess Leia (Calculated Distraction) — When Played/On Attack: exhaust up to 2 units
    case "IC27_138": //Banshee (Scream Machine) — On Attack: may search the top 5 for a non-unit card, put it on top
    case "LAW_095": //Finn (Looking Closer) — On Attack: may Shield a non-unique unit
    case "LAW_107": //Swoop Bike Marauder — On Attack: draw a card
    case "LAW_158": //Khetanna — When Played/On Attack: next Underworld unit costs 1 less
    case "LAW_163": //The Sarlacc of Carkoon — On Attack: unit from discard to deck bottom → damage = its power
    case "LAW_178": //Persecutor — When Played/On Attack: choose an arena, may deal 3 to each unit in it
    case "LAW_182": //Weazel — On Attack: another friendly unit gains Raid 2
    case "LAW_184": //Aerie — On Attack: 2 damage to an enemy ground unit and 2 to a base
    case "LAW_191": //Arvel Skeen — When Played/On Attack: may defeat a Credit → 1 damage to a unit or base
    case "LAW_221": //Lieutenant Gorn — On Attack: take control of an enemy Credit token
    case "LAW_224": //Liberty — When Played/On Attack: exhaust an enemy unit, return its cheap upgrades
    case "LAW_064": //Zuckuss (Dangerous) — On Attack: with another Bounty Hunter, may deal damage = power to a ground unit
    case "LAW_068": //Millennium Falcon (Dodging Patrols) — On Attack: may give a space unit –2/–0 and a ground unit +2/+0
    case "LAW_076": //Vult Skerris's Defender — On Attack: may deal 1 damage to a space unit and exhaust it
    case "JTL_243": //Quasar TIE Carrier — On Attack: create a TIE Fighter token
    case "LAW_037": //Han Solo (Hibernation Sick) — On Attack: XP to this unit
    case "LAW_032": //Cad Bane (Now It's My Turn) — On Attack: defeat Credits → XP per Credit
    case "LAW_031": //Bossk (Join Our Merry Band) — On Attack: +1/+1 to a unit, may give –1/–1
    case "JTL_240": //Fett's Firespray — When Played/On Attack: indirect damage to a player
    case "JTL_250": //Sabine's Masterpiece — On Attack: one effect per aspect you control
    case "JTL_152": //Tactical Heavy Bomber — On Attack: indirect damage equal to its power; a base hit → draw
    case "IC27_157": //The Mandalorian — On Attack: an exhausted defender gets –4/–0 for this attack
    case "HMW_248": //Defoliator Tank — On Attack: may pay 2 to give the defender 2 Weakness tokens
    case "LAW_214": //Boba Fett (For a Price) — On Attack: may pay 1 to deal 3 to a ground unit
    case "ASH_248": //Neel — On Attack: next unit with 1 or less power enters play ready
    case "SEC_188": //Darth Traya — On Attack: may ready a non-unit leader
    case "SEC_004": //Leia Organa (SEC, deployed) — On Attack: may disclose, then give an XP token
    case "LOF_002": //Mother Talzin (deployed) — On Attack: may give a unit -1/-1 this phase
    case "JTL_004": //Rose Tico (deployed) — On Attack: may heal 2 damage from a Vehicle unit
    case "LOF_005": //Morgan Elsbeth (deployed) — On Attack: next keyword-sharing unit costs 1 less
    case "LOF_009": //Darth Maul (deployed) — On Attack: deal 1 to a unit and 1 to a different unit
    case "LOF_014": //Grand Inquisitor (deployed) — On Attack: defender gets -2/-0 for this attack
    case "LOF_015": //Cal Kestis (deployed) — On Attack: opponent exhausts a ready unit they control
    case "JTL_010": //Captain Phasma (deployed) — On Attack: if First Order played, may deal 1 to a unit + 1 to a base
    case "JTL_147": //Black One — On Attack: if you control Poe Dameron, may deal 1 damage to a unit
    case "JTL_151": //Red Five — On Attack: may deal 2 damage to a damaged unit
    case "LOF_045": //Yaddle — On Attack: each other friendly Jedi gains Restore 1 this phase
    case "SEC_087": //Dedra Meero — On Attack: create a Spy token
    case "JTL_160": //Supporting Eta-2 — On Attack: may give a ground unit +2/+0 this phase
    case "HMW_014": //Wicket (deployed) — On Attack: draw if you control a unit that costs 3 or less
    case "HMW_005": //Jar Jar Binks (deployed) — On Attack: if you gave a token upgrade, may 1 dmg to a unit + heal 1 from a base
    case "JTL_157": //Relentless Firespray — On Attack: ready this unit (once each round)
    case "JTL_132": //First Order Stormtrooper — On Attack/When Defeated: 1 indirect damage to a player
    case "JTL_133": //Allegiant General Pryde — On Attack: if you have initiative, 2 indirect damage
    case "JTL_149": //Red Squadron Y-Wing — On Attack: 3 indirect damage to the defending player
    case "JTL_237": //TIE Bomber — same On Attack as JTL_149
    case "SHD_153": //Poe Dameron — On Attack: discard up to 3, then one different option per discard
    case "SHD_064": //Survivors' Gauntlet — When Played/On Attack: may move an upgrade between units of the same controller
    case "SHD_150": //Koska Reeves — On Attack: if upgraded, may deal 2 damage to a ground unit
    case "SHD_139": //Krrsantan — On Attack: may deal 1 damage to a ground unit per damage on this unit
    case "SHD_091": //Jabba's Rancor — When Played/On Attack: 3 damage to another friendly ground unit and 3 to an enemy ground unit
    case "SEC_244": //Darth Nihilus — When Played/On Attack: 3 damage to the lowest-HP other unit
    case "LOF_082": //Vaneé — When Played/On Attack
    case "LOF_003": //Ahsoka Tano (deployed) — On Attack: may give a friendly unit Sentinel
    case "SOR_179": //Boba Fett - Disintegrator
    case "SOR_040": //Avenger - Hunting Star Destroyer
    case "SOR_188": //Chopper
    case "SOR_047": //Kanan Jarrus
    case "SOR_050": //The Ghost - Spectre Home Base
    case "SOR_119": //Reinforcement Walker
    case "SOR_059": //2-1B Surgical Droid
    case "LOF_250": //Medical Frigate — same On Attack as SOR_059
    case "SOR_116": //Steadfast Battalion (General Grievous)
    case "SOR_158": //Jedha Agitator (Cassian Andor)
    case "SOR_208": //Outer Rim Headhunter (Swoop Racer)
    case "SOR_244": //Snowspeeder (Concord Dawn Interceptors)
    case "SOR_236": //R2-D2 - Ignoring Protocol
    case "SOR_206": //Mining Guild TIE Fighter
    case "SOR_006": //Emperor Palpatine - Galactic Ruler
    case "LAW_013": //Chewbacca - Hero of Kessel (deployed)
    case "JTL_018": //Kazuda Xiono - Best Pilot in the Galaxy (deployed)
    case "JTL_008": //Wedge Antilles - Leader of Red Squadron (deployed)
    case "SOR_005": //Luke Skywalker - Faithful Friend (deployed)
    case "SOR_007": //Grand Moff Tarkin - Ruthless Strategist (deployed)
    case "SOR_011": //Grand Inquisitor - Hunting the Jedi (deployed)
    case "SHD_003": //Finn - This is a Rescue (deployed)
    case "SHD_004": //Rey - More Than a Scavenger (deployed)
    case "IC27_002": //Rey - In Balance (deployed)
    case "IC27_005": //Darth Maul - Mechanism of Menace (deployed)
    case "SOR_010": //Darth Vader - Dark Lord of the Sith
    case "SOR_014": //Sabine Wren - Galvanized Revolutionary
    case "SHD_012": //Bo-Katan Kryze - Princess in Exile
    case "TWI_005": //Count Dooku - Face of the Confederacy
    case "TWI_186": //San Hill - Chairman of the Banking Clan
    case "SEC_085": //Vice Admiral Rampart - On Schedule
    case "SEC_065": //Nala Se - Chief Medical Scientist
    case "SOR_142": //Explosives Artist - Sabine Wren
    case "SOR_131": //Fifth Brother
    case "SOR_056": //Bendu
    case "SEC_110": //GNK Power Droid
    case "SOR_067": //Rugged Survivors
    case "LAW_079": //K-2SO — On Attack: may deal 3 damage to a damaged ground unit
    case "SHD_170": //IG-11 — On Attack: may deal 3 damage to a damaged ground unit (same text as K-2SO)
    case "ASH_043": //Corona Four — On Attack: may give a unit -2/-0 for this phase
    case "ASH_056": //Huyang — On Attack: may give an upgraded unit -4/-0 for this phase
    case "ASH_083": //Summa-verminoth — On Attack: defeat all other space units
    case "JTL_186": //Mist Hunter — On Attack: if you played a Bounty Hunter or Pilot card this phase, may draw
    case "LAW_173": //BT-1 — On Attack: discard top of deck; if Aggression, may deal 1 to a ground unit
    case "LAW_174": //0-0-0 — On Attack: may put an Aggression card from discard on deck bottom; deal 1 to each enemy base
    case "LAW_238": //Scavenging Sandcrawler
    case "JTL_056": //Hondo Ohnaka - You Cannot Run From Your Name
    case "TWI_094": //Shaak Ti - Unity Wins Wars
    case "SOR_008": //Hera Syndulla (deployed) — On Attack: may give an XP token to another unique unit
    case "TWI_002": //Nute Gunray (deployed) — On Attack: create a Battle Droid token
    case "HMW_047": //Eravana — On Attack: create a Beast token and ready it
    case "TWI_006": //Wat Tambor (deployed) — On Attack: if a friendly unit was defeated this phase, may give +2/+2
    case "TWI_085": //Kalani — On Attack: may give another unit (up to 2 with the initiative) +2/+2 for this phase
    case "SHD_046": //Rey (Keeping the Past) — On Attack: may heal 2 from a unit; non-Heroism → Shield
    case "SHD_142": //Pre Vizsla — When Played/On Attack: may pay for an upgrade on another non-Vehicle unit and take it
    case "JTL_037": //Banshee — On Attack: may deal damage to a unit equal to the damage on this unit
    case "ASH_035": //Tatooine Repulsor Train — On Attack: 2 damage to a ground unit per friendly exhausted unit
    case "ASH_003": //Baylan Skoll (deployed) — On Attack: may give the lone non-leader unit in an arena +2/+2 and Sentinel
    case "JTL_117": //General Draven — On Attack: create an X-Wing token
    case "IC27_064": // reprint of JTL_088
    case "JTL_088": //Captain Phasma (On My Command) — On Attack: may give another First Order unit +2/+2
    case "ASH_012": //Vane (deployed) — On Attack: may defeat a friendly upgrade to deal 2 to the defender or a base
    case "SHD_141": //Kylo Ren (Killing the Past) — On Attack: a unit gets +2/+0 this phase; non-Villainy → Experience
    case "TWI_014": //Asajj Ventress (deployed) — On Attack: if you played an event this phase, +1/+0 and first strike
    case "ASH_132": //Queen Soruna — On Attack: may reveal a unit from hand to deal 3 damage to a unit with the same cost
    case "ASH_146": //Justifier — On Attack: may deal 1 damage to a unit; if defeated, give an Advantage token to a unit
    case "ASH_149": //Eviscerator — On Attack: give 2 Advantage tokens to each other friendly unit
    case "ASH_157": //Danger Squadron Wingmen — On Attack: may give an Advantage token to another unit
    case "ASH_172": //Razor Crest — On Attack: may discard a card from hand for +2/+0 this attack
    case "IC27_006": //Luke Skywalker - I Have to Face Him (deployed) — the same On Attack
    case "IBH_006": //Rebellion Y-Wing — On Attack: deal 1 damage to a base
    case "IBH_024":
    case "IBH_032":
    case "IBH_010": //Han Solo — On Attack: the defender gets -2/-0 for this attack
    case "IBH_042":
    case "IBH_060": //Admiral Piett — On Attack: if you control an Aggression unit, draw a card
    case "IBH_065":
    case "IBH_053": //Darth Vader (deployed) — On Attack: deal 2 damage to a base
    case "LAW_181": //Cloud-Rider Veteran — same On Attack as IBH_053 (deployed)
    case "IBH_001": //Leia Organa (deployed) — On Attack: heal 1 from a friendly unit and 1 from another
      return true;
    default: break;
  }

  return false;
}

export function EffectGrantsOnAttack(cardId: string): boolean {
  switch (cardId) {
    case "JTL_156": //Trench Run
    case "LOF_205": //Force Speed
    case "LAW_169": //Payroll Heist
      return true;
    default: break;
  }

  return false;
}

export function UpgradeGrantsOnAttack(cardId: string, player?: PlayerId, playId?: string): boolean {
  if (playId) { // SEC_046: a named upgrade grants nothing.
    const gs = GetGame()?.currentGameState;
    const host = AllUnits().find(u => u.upgrades.some(x => x.playId === playId));
    if (host && UpgradeBlanked(gs, host.upgrades.find(x => x.playId === playId)!, host)) return false;
  }
  if (player && playId) {
    //for conditional on-attack abilities granted by upgrades

    // Jedi Lightsaber / Fallen Lightsaber — "Attached unit gains: On Attack: ... if it's a Force
    // unit" is printed as a condition on the GAIN, so a non-Force host has no On Attack at all.
    if (cardId === "SOR_054" || cardId === "SOR_137") {
      const host = AllUnits().find(u => u.upgrades.some(upg => upg.playId === playId));
      if (!host) return false;
      return TraitContains(host.cardId, "Force", host.controller, host.playId);
    }

    // LOF_187 Corrupted Saber — "If attached unit is a Force unit, it gains: 'On Attack: …'"
    if (cardId === "LOF_187") {
      const host187 = AllUnits().find(u => u.upgrades.some(upg => upg.playId === playId));
      return !!host187 && TraitContains(host187.cardId, "Force", host187.controller, host187.playId);
    }

    // TWI_121 General's Blade — "If attached unit is a Jedi, it gains: 'On Attack: …'"
    if (cardId === "TWI_121") {
      const host121 = AllUnits().find(u => u.upgrades.some(upg => upg.playId === playId));
      return !!host121 && TraitContains(host121.cardId, "Jedi", host121.controller, host121.playId);
    }

    // Luke Skywalker (Hero of Yavin) as a Pilot upgrade only grants the On Attack
    // "If it's a Fighter" — a piloted Transport or Capital Ship gains nothing.
    if (cardId === "JTL_012") {
      const attached = GetUnitsForPlayer(player).find(u => u.upgrades.some(upg => upg.playId === playId));
      if (!attached) return false;
      return UnitTraits(attached).includes("Fighter");
    }
  }

  switch (cardId) {
    case "LAW_125": //Watchful — grants "On Attack: look at the top card of a deck; may bottom it."
    case "JTL_008": //Wedge Antilles piloting — grants "On Attack: next Pilot card costs 1 less."
    case "JTL_046": //Paige Tico piloting — grants "On Attack: XP to this unit, then 1 damage to it."
    case "SEC_038": //Condemn — grants "On Attack: the defending player may disclose for –6/–0" while attacking
    case "SHD_104": //Inspiring Mentor — grants "On Attack/When Defeated: XP to another friendly unit."
    case "IC27_085": // reprint of SHD_104
    case "JTL_048": //Cassian Andor piloting — grants "On Attack: discard the defending player's top card; ≤3 cost → draw."
    case "JTL_066": //Trace Martez piloting — grants "On Attack: may heal 2 total from any units."
    case "JTL_139": //Dengar piloting — grants "On Attack: 2 indirect damage to a player (3 if Underworld)."
    case "JTL_187": //Bossk piloting — grants "On Attack: exhaust the defender, 1 damage to it."
    case "LAW_186": //Enfys Nest's Helmet — grants "On Attack: may give another unit +3/+0 for this phase."
    case "TS26_52": //Sith Traditions — grants "On Attack: Give an Experience token to this unit."
    case "TS26_35": //Ahsoka's Lightsabers — grants "On Attack: may Shield an enemy unit; next event 2 less."
    case "LOF_187": //Corrupted Saber (conditional: only a Force host)
    case "JTL_035": //Tam Ryvora piloting — grants "On Attack: an enemy unit in this arena –1/–1 this phase."
    case "TWI_121": //General's Blade (conditional: only a Jedi host)
    case "LAW_225": //Han's Golden Dice — grants "On Attack: discard from your deck; odd cost, a Credit."
    case "LOF_051": //Jedi Holocron — grants "On Attack: may heal 3 from another unit."
    case "SHD_074": //Vambrace Grappleshot — grants "On Attack: Exhaust the defender."
    case "SHD_175": //Armed to the Teeth — grants "On Attack: Give another friendly unit +2/+0 for this phase."
    case "SHD_126": //The Darksaber
    case "SHD_177": //Vambrace Flamethrower
    case "SOR_121": //Hardpoint Heavy Blaster
    case "SOR_214": //Smuggling Compartment
    case "SOR_054": //Jedi Lightsaber (conditional: only fires if attached unit is Force)
    case "SOR_137": //Fallen Lightsaber (conditional: only fires if attached unit is Force)
    case "LOF_138": //Sith Holocron — grants "On Attack: may deal 2 to a friendly unit for +2/+0"
    case "IC27_111": // reprint of LOF_139
    case "LOF_139": //Battle Fury — grants "On Attack: Discard a card from your hand."
    case "SEC_264": //Clandestine Connections
    case "SEC_210": //Stolen Starpath Unit — grants "On Attack: name a card, reveal, make Spies"
    case "JTL_018": //Kazuda Xiono piloting — grants his On Attack to the attached Vehicle
    case "JTL_142": //Darth Vader (Scourge of Squadrons) piloting — 1 damage, then 1 more on a kill
    case "JTL_172": //Twin Laser Turret — 1 damage to each of up to 2 units in this arena
    case "JTL_227": //Superheavy Ion Cannon — may exhaust a defending non-leader unit, then indirect = its power
      return true;
    default: return false;
  }
}

export function GetPlayer(game: GameState, player: PlayerId): PlayerState {
  return player === 1 ? game.player1 : game.player2;
}

export function GetOtherPlayer(player: PlayerId): PlayerId {
  return player === 1 ? 2 : 1;
}

export function GetAllUnits(game: GameState): Unit[] {
  return [
    ...game.player1.groundArena,
    ...game.player1.spaceArena,
    ...game.player2.groundArena,
    ...game.player2.spaceArena,
  ] as Unit[];
}

/** All units from both arenas of both players. Requires active game singleton. */
/**
 * SEC_104 Figure of Unity — the host gains "While this unit is ready, each other friendly unit gains
 * Overwhelm, Raid 1, and Restore 1." How many such hosts are granting to `playId`.
 */
export function FigureOfUnityGrants(playId: string, player: PlayerId): number {
  return GetUnitsForPlayer(player).filter(u => u.playId !== playId && u.ready
    && u.upgrades.some(x => x.cardId === "SEC_104") && !Unit.FromInterface(u).LostAbilities()).length;
}
export function AllUnits(): Unit[] {
  return GetAllUnits(GetGameState());
}

/**
 * How many upgrades are on the units `player`'s opponent controls — token upgrades and Pilots
 * included, since each is an upgrade on a unit; a base's Fortify upgrades are on no unit and don't
 * count. (SHD_189 Slaver's Freighter.)
 */
export function UpgradesOnEnemyUnits(player: PlayerId): number {
  return GetUnitsForPlayer(GetOtherPlayer(player)).reduce((n, u) => n + u.upgrades.length, 0);
}

/**
 * "Ready another unit with `maxPower` or less power" — either side's units other than
 * `excludePlayId`, by CURRENT power, that are exhausted and allowed to ready (readying a ready unit
 * would do nothing, so it is not offered).
 */
export function ReadyableUnitsWithPowerAtMost(gs: GameState, maxPower: number, excludePlayId?: string): Unit[] {
  return AllUnits().filter(u =>
    u.playId !== excludePlayId
    && !u.ready
    && CanUnitReady(gs, u)
    && Unit.FromInterface(u).CurrentPower() <= maxPower);
}

/**
 * "Defeat a non-leader unit with `maxPower` or less power" — the units `player` may pick. Either
 * side's, by CURRENT power (a buff carries a unit out of range), minus enemy units immune to being
 * defeated by enemy abilities. Shared by HMW_102 Dragon's Might and HMW_068 Imperial Commandos;
 * their resolution re-checks it, since the offer is only a filter.
 */
export function DefeatableNonLeadersWithPowerAtMost(player: PlayerId, maxPower: number): Unit[] {
  return AllUnits().filter(u => {
    const unit = Unit.FromInterface(u);
    return !unit.IsLeader()
      && unit.CurrentPower() <= maxPower
      && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player);
  });
}

/** All ground units from both players. Requires active game singleton. */
export function AllGroundUnits(): Unit[] {
  const gs = GetGameState();
  return [...gs.player1.groundArena, ...gs.player2.groundArena] as Unit[];
}

/** All space units from both players. Requires active game singleton. */
export function AllSpaceUnits(): Unit[] {
  const gs = GetGameState();
  return [...gs.player1.spaceArena, ...gs.player2.spaceArena] as Unit[];
}

/** All units that have the given aspect (e.g. "Villainy", "Vigilance"). */
export function UnitsWithAspect(aspect: string): Unit[] {
  return AllUnits().filter(u => CardAspects(u.cardId).includes(aspect));
}

export function GetUnitByPlayId(game: GameState, playId: string): Unit | null {
  return GetAllUnits(game).find((u) => u.playId === playId) ?? null;
}

/**
 * Applies one-shot damage prevention (LOF_220 Shien Flurry: "the next time it would be dealt
 * damage this phase, prevent 2 of that damage") to a damage instance about to hit `targetPlayId`.
 * Returns the reduced amount, and consumes the effect the first time a real (>0) instance occurs.
 * Applied BEFORE any Shield absorption, so a fully-prevented instance leaves a Shield token intact.
 */
/**
 * ASH_062 The Mandalorian (Devoted Rescuer) — "If damage would be dealt to ANOTHER friendly unit,
 * you may defeat a Shield token on this unit. If you do, prevent that damage."
 *
 * Returns the protecting Mandalorian when `protectedPlayId` could be covered by one: a live
 * ASH_062 its controller owns, abilities intact, carrying at least one Shield token, and not the
 * protected unit itself ("another"). Bases are never units, so a base playId finds nothing.
 */
export function MandoProtector(gs: GameState, protectedPlayId: string) {
  const protectedUnit = GetUnitByPlayId(gs, protectedPlayId);
  if (!protectedUnit) return null;
  const mando = GetUnitsForPlayer(protectedUnit.controller).find(
    u => u.cardId === "ASH_062"
      && u.playId !== protectedPlayId
      && u.upgrades.some(up => up.cardId === "SOR_T02")
      && !Unit.FromInterface(u).LostAbilities(),
  );
  return mando ?? null;
}

/** Marks one instance of damage to `playId` as prevented by ASH_062. Consumed on the next hit. */
export const MANDO_PREVENT = "ASH_062_prevent";

/** The same one-shot prevention, armed by SEC_101 Queen Amidala's sacrifice. */
export const AMIDALA_PREVENT = "SEC_101_prevent";

let allTraits: string[] | null = null;

/**
 * "Shares a trait" (SEC_101). Read through TraitContains so granted and suppressed traits count —
 * those are hand-coded per card rather than listed anywhere — by testing every trait in the card
 * database against both units.
 */
export function UnitsShareATrait(a: UnitInterface, b: UnitInterface): boolean {
  allTraits ??= [...new Set(GetAllCardIds().flatMap(id => CardTraits(id)))];
  return allTraits.some(t =>
    TraitContains(a.cardId, t, a.controller, a.playId) && TraitContains(b.cardId, t, b.controller, b.playId));
}

/**
 * Every optional "if damage would be dealt to this unit … prevent that damage" replacement that
 * could cover `protectedPlayId` right now, in the order they are offered. Each one costs something
 * different to accept:
 *  - ASH_062 The Mandalorian — defeat a Shield token on him (covers ANOTHER friendly unit);
 *  - SEC_101 Queen Amidala — defeat another friendly unit sharing a trait with her (covers herself).
 */
export type DamageProtector =
  | { kind: "ASH_062"; controller: PlayerId }
  | { kind: "SEC_101"; controller: PlayerId; sacrificePlayIds: string[] };

export function DamageProtectors(gs: GameState, protectedPlayId: string): DamageProtector[] {
  const protectedUnit = GetUnitByPlayId(gs, protectedPlayId);
  if (!protectedUnit) return [];
  const protectors: DamageProtector[] = [];
  const mando = MandoProtector(gs, protectedPlayId);
  if (mando) protectors.push({ kind: "ASH_062", controller: mando.controller });
  if (protectedUnit.cardId === "SEC_101" && !Unit.FromInterface(protectedUnit).LostAbilities()) {
    const sacrifices = GetUnitsForPlayer(protectedUnit.controller)
      .filter(u => u.playId !== protectedPlayId && UnitsShareATrait(protectedUnit, u));
    if (sacrifices.length > 0) {
      protectors.push({ kind: "SEC_101", controller: protectedUnit.controller, sacrificePlayIds: sacrifices.map(u => u.playId) });
    }
  }
  return protectors;
}

/** True when a one-shot prevention (ASH_062 / SEC_101) is already armed on `playId`. */
export function DamagePreventionArmed(gs: GameState, playId: string): boolean {
  return gs.currentEffects.some(e => (e.cardId === MANDO_PREVENT || e.cardId === AMIDALA_PREVENT) && e.targetPlayId === playId);
}

/** Arms SEC_101's one-shot prevention on Amidala, once her sacrifice has been defeated. */
export function ArmAmidalaPrevention(gs: GameState, amidalaPlayId: string, controller: PlayerId): void {
  gs.currentEffects.push({ cardId: AMIDALA_PREVENT, duration: "ForAttack", affectedPlayer: controller, targetPlayId: amidalaPlayId });
}

/**
 * Spends one of the protector's Shield tokens and arms the one-shot prevention on the unit it is
 * covering. Returns false when the Shield vanished between the offer and the answer.
 */
export function SpendMandoShield(gs: GameState, protectedPlayId: string, log?: string[]): boolean {
  const mando = MandoProtector(gs, protectedPlayId);
  if (!mando) return false;
  const shieldIdx = mando.upgrades.findIndex(u => u.cardId === "SOR_T02");
  if (shieldIdx === -1) return false;
  mando.upgrades.splice(shieldIdx, 1);
  gs.currentEffects.push({
    cardId: MANDO_PREVENT,
    duration: "ForAttack",
    affectedPlayer: mando.controller,
    targetPlayId: protectedPlayId,
  });
  if (log) {
    const covered = GetUnitByPlayId(gs, protectedPlayId);
    log.push(`${CardTitle("ASH_062")}: defeated a Shield token to prevent the damage to ${covered ? CardTitle(covered.cardId) : "a friendly unit"}.`);
  }
  return true;
}

/**
 * "…for each arena in which you control the most units." (ASH_108 Crix Madine.)
 *
 * Counts an arena only on a STRICT majority — a tie, including the common 0-v-0 in an empty space
 * arena, is not "the most". Returns the number of such arenas, 0 to 2.
 */
export function ArenasWhereYouControlTheMostUnits(player: PlayerId): number {
  const opponent: PlayerId = player === 1 ? 2 : 1;
  let arenas = 0;
  for (const arena of ["Ground", "Space"] as const) {
    if (NumberOfUnitsInArena(player, arena) > NumberOfUnitsInArena(opponent, arena)) arenas += 1;
  }
  return arenas;
}

/**
 * ASH_008 Moff Gideon (deployed) — "This unit gains each of the following keywords if it is on an
 * Imperial unit in your discard pile."
 *
 * Only PRINTED keywords count: `hasKeyword` is called with a bare cardId and no playId, so the
 * dictionaries fall through to their static lists and an in-play conditional grant can never be
 * read off a card sitting in the discard. Gideon himself is skipped so a dictionary that calls
 * back into this cannot recurse.
 */
export function ImperialUnitInDiscardHasKeyword(
  player: PlayerId,
  hasKeyword: (cardId: string) => boolean,
): boolean {
  const game = GetGame();
  if (!game) return false;
  return GetPlayer(game.currentGameState, player).discard.some(
    c => c.cardId !== "ASH_008" && !NameBlanked(game.currentGameState, c.cardId, player)
      && CardType(c.cardId) === "Unit"
      && TraitContains(c.cardId, "Imperial", player)
      && hasKeyword(c.cardId),
  );
}

/**
 * Whether a LEADER unit left play defeated this phase, either player's. Read by ASH_093 Captain
 * Pellaeon ("While a leader unit has been defeated this phase, this unit gains Raid 3").
 */
export function LeaderUnitWasDefeatedThisPhase(): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.roundState.cardsLeftPlayThisPhase.some(
    e => (e.reason === "defeated" || e.reason === "token-defeated") && CardIsLeader(e.cardId),
  );
}

/**
 * SHD_163 Migs Mayfeld (Triggerman) — "When A PLAYER discards a card from their hand: You may deal
 * 2 damage to a unit or base. Use this ability only once each round."
 *
 * "A player" means either of them, so this fires on its controller's own discards too. The
 * once-per-round marker is set when the ability is USED, not when it is offered.
 */
export function QueueMigsMayfeldReaction(gs: GameState, discardingPlayer: PlayerId): void {
  void discardingPlayer;
  for (const controller of [1, 2] as const) {
    const migs = GetUnitsForPlayer(controller).find(
      u => u.cardId === "SHD_163" && !Unit.FromInterface(u).LostAbilities(),
    );
    if (!migs) continue;
    const usedThisRound = gs.currentEffects.some(
      e => e.cardId === "SHD_163_usedThisRound" && e.affectedPlayer === controller,
    );
    if (usedThisRound) continue;
    gs.triggerBag.push({
      triggerType: "card-played-reaction",
      cardId: "SHD_163",
      fromPlayer: controller,
      playId: migs.playId,
      nested: gs.triggerBag.length > 0,
    });
  }
}

/** A unit's REMAINING hit points: its current HP less the damage on it. Never negative. */
export function UnitRemainingHp(unit: UnitInterface): number {
  return Math.max(0, Unit.FromInterface(unit).CurrentHP());
}

/**
 * Either player's non-leader units with `maxHp` or less remaining HP that `player`'s ability can
 * defeat (LAW_004 Aurra Sing). An enemy unit immune to enemy defeat is left out.
 */
export function DefeatableNonLeaderUnitsAtOrBelowHp(player: PlayerId, maxHp: number): Unit[] {
  return AllUnits().filter(u => !IsLeaderUnit(u) && UnitRemainingHp(u) <= maxHp
    && (u.controller === player || !UnitImmuneToEnemyDefeat(u)));
}

/**
 * Replacements that depend on WHO is dealing card-ability damage (combat never comes through here):
 * LOF_108 Malakili stops friendly Creatures hurting friendly units, and SEC_042 Cassian Andor prevents
 * 2 from an enemy card. Returns what is left of the instance.
 */
export function AbilityDamageReplacement(
  gs: GameState, sourceCardId: string, sourcePlayer: PlayerId | undefined, targetPlayId: string, amount: number, log?: string[],
): number {
  const target = GetUnitByPlayId(gs, targetPlayId);
  if (!target) return amount;
  // Who controls the source: as told, else the copies in play, else whoever's action this is.
  const inPlay = GetAllUnits(gs).filter(u => u.cardId === sourceCardId).map(u => u.controller);
  const source = sourcePlayer ?? (inPlay.includes(target.controller) ? target.controller : inPlay[0]) ?? gs.roundState.actingPlayer;
  if (source === target.controller && CardType(sourceCardId) === "Unit" && TraitContains(sourceCardId, "Creature", source)
      && GetUnitsForPlayer(target.controller).some(u => u.cardId === "LOF_108" && !Unit.FromInterface(u).LostAbilities())) {
    log?.push(`${CardTitle("LOF_108")}: prevented ${amount} damage to ${CardTitle(target.cardId)}.`);
    return 0;
  }
  if (target.cardId === "SEC_042" && source !== target.controller && !Unit.FromInterface(target).LostAbilities()) {
    const prevented = Math.min(2, amount);
    log?.push(`${CardTitle("SEC_042")}: prevented ${prevented} damage.`);
    return amount - prevented;
  }
  return amount;
}

/**
 * SEC_050 Vigil — "If damage would be dealt to another friendly unit, prevent 1 of that damage. If
 * damage would be dealt to this unit by another card, deal that much damage plus 1 instead."
 */
function vigilPrevention(gs: GameState, targetPlayId: string, amount: number, log?: string[]): number {
  const target = GetUnitByPlayId(gs, targetPlayId);
  if (!target) return amount;
  if (GetUnitsForPlayer(target.controller).some(u => u.playId !== targetPlayId && isActiveVigil(u))) {
    amount -= 1;
    log?.push(`${CardTitle("SEC_050")}: prevented 1 damage.`);
  }
  return amount;
}

const isActiveVigil = (u: UnitInterface) => u.cardId === "SEC_050" && !Unit.FromInterface(u).LostAbilities();

/** The "+1" half of Vigil. Damage already prevented to nothing stays nothing. */
export function VigilIncrease(gs: GameState, targetPlayId: string, amount: number): number {
  const target = GetUnitByPlayId(gs, targetPlayId);
  return amount > 0 && target && isActiveVigil(target) ? amount + 1 : amount;
}

/** Marker: all combat damage dealt to and by the unit is prevented (IC27_035 Yoda). */
export const COMBAT_DAMAGE_PREVENTED = "combat_damage_prevented";
/** Marker: only the combat damage dealt TO the unit is prevented (TS26_59 Brothers). */
export const COMBAT_DAMAGE_TO_PREVENTED = "combat_damage_to_prevented";

/**
 * Whether the combat damage `dealer` would deal (to `receiver`, when it is a unit) is prevented
 * outright. It is prevention, not "can't deal": unpreventable damage lands anyway.
 */
export function CombatDamagePrevented(gs: GameState, dealer: UnitInterface, receiver?: UnitInterface): boolean {
  const marked = gs.currentEffects.some(e =>
    (e.cardId === COMBAT_DAMAGE_PREVENTED && (e.targetPlayId === dealer.playId || e.targetPlayId === receiver?.playId))
    || (e.cardId === COMBAT_DAMAGE_TO_PREVENTED && e.targetPlayId === receiver?.playId));
  return marked && !DamageIsUnpreventable(dealer.cardId, dealer.controller, dealer.playId);
}

export function ApplyDamagePrevention(gs: GameState, targetPlayId: string, amount: number, log?: string[]): number {
  return VigilIncrease(gs, targetPlayId, preventDamage(gs, targetPlayId, amount, log));
}

function preventDamage(gs: GameState, targetPlayId: string, amount: number, log?: string[]): number {
  if (amount <= 0) return amount;

  amount = vigilPrevention(gs, targetPlayId, amount, log);
  if (amount <= 0) return 0;

  // SEC_067 Umbaran Mobile Cannon — "The first time this unit would take damage each phase, prevent that damage."
  const cannon = GetUnitByPlayId(gs, targetPlayId);
  if (cannon?.cardId === "SEC_067" && !Unit.FromInterface(cannon).LostAbilities()
      && !gs.currentEffects.some(e => e.cardId === "SEC_067_used" && e.targetPlayId === targetPlayId)) {
    gs.currentEffects.push({ cardId: "SEC_067_used", duration: "Phase", affectedPlayer: cannon.controller, targetPlayId });
    log?.push(`${CardTitle("SEC_067")}: prevented ${amount} damage.`);
    return 0;
  }
  // TWI_053 Finn — "For this phase, if damage would be dealt to that unit, prevent 1 of that damage."
  amount -= gs.currentEffects.filter(e => e.cardId === "TWI_053" && e.targetPlayId === targetPlayId).length;
  if (amount <= 0) return 0;

  // SHD_224 Boba Fett's Armor — "If attached unit is Boba Fett and damage would be dealt to him,
  // prevent 2 of that damage." Read through his unit-side title, so any Boba Fett counts.
  const armored = GetUnitByPlayId(gs, targetPlayId);
  if (armored?.upgrades.some(u => u.cardId === "SHD_224") && UnitTitle(armored) === "Boba Fett") {
    const prevented224 = Math.min(2, amount);
    amount -= prevented224;
    if (log) log.push(`${CardTitle("SHD_224")}: prevented ${prevented224} damage.`);
    if (amount <= 0) return 0;
  }

  // HMW_088 Numa — "If this unit would be dealt damage, prevent 1 of that damage." Static and
  // per-instance, so it applies first and the effects below see what is left of the instance.
  const numa = GetUnitByPlayId(gs, targetPlayId);
  if (numa?.cardId === "HMW_088" && !Unit.FromInterface(numa).LostAbilities()) {
    amount -= 1;
    if (log) log.push(`${CardTitle("HMW_088")}: prevented 1 damage.`);
    if (amount <= 0) return 0;
  }

  // ASH_062 The Mandalorian / SEC_101 Queen Amidala — a cost was paid to prevent THIS instance.
  // One-shot: unlike JTL_193 below it covers a single hit, so it is consumed the moment it fires
  // rather than waiting for the ForAttack cleanup (an ability could damage the same unit later in
  // the attack).
  const oneShotIdx = gs.currentEffects.findIndex(
    e => (e.cardId === MANDO_PREVENT || e.cardId === AMIDALA_PREVENT) && e.targetPlayId === targetPlayId,
  );
  if (oneShotIdx !== -1) {
    const [oneShot] = gs.currentEffects.splice(oneShotIdx, 1);
    if (log) {
      const covered = GetUnitByPlayId(gs, targetPlayId);
      const source = oneShot.cardId === MANDO_PREVENT ? "ASH_062" : "SEC_101";
      log.push(`${CardTitle(source)}: prevented ${amount} damage to ${covered ? CardTitle(covered.cardId) : "a unit"}.`);
    }
    return 0;
  }

  // JTL_193 I Have You Now: "Prevent ALL damage that would be dealt to it during this attack."
  // Unlike the one-shot below it is not consumed here — it covers every damage instance of the
  // attack and is cleared by the ForAttack cleanup when the attack ends.
  if (gs.currentEffects.some(e => e.cardId === "JTL_193_prevent" && e.targetPlayId === targetPlayId)) {
    if (log) {
      const shielded = GetUnitByPlayId(gs, targetPlayId);
      log.push(`${CardTitle("JTL_193")}: prevented ${amount} damage to ${shielded ? CardTitle(shielded.cardId) : "a unit"}.`);
    }
    return 0;
  }

  const idx = gs.currentEffects.findIndex(e => e.cardId === "LOF_220_prevent" && e.targetPlayId === targetPlayId);
  if (idx === -1) return amount;
  const prevent = gs.currentEffects[idx].value ?? 0;
  gs.currentEffects.splice(idx, 1); // one-shot — consumed on the next damage instance
  const reduced = Math.max(0, amount - prevent);
  const prevented = amount - reduced;
  if (prevented > 0 && log) {
    const target = GetUnitByPlayId(gs, targetPlayId);
    log.push(`${CardTitle("LOF_220")}: prevented ${prevented} damage to ${target ? CardTitle(target.cardId) : "a unit"}.`);
  }
  return reduced;
}

/**
 * Card ids granting a unit immunity to enemy card abilities, whether printed on the unit itself or
 * granted by an attached Pilot upgrade. Empty once the unit loses its abilities — the protection is
 * an ability like any other (LAW_132 The Tree Remembers strips it).
 *
 * Combat is not a card ability, so combat still damages/defeats these units — every immunity vector
 * routes through a card ability's target selection or DealDamageToUnit, never through combat.
 */
function ImmunityGrants(unit: UnitInterface): string[] {
  if (Unit.FromInterface(unit).LostAbilities()) return [];
  const grants: string[] = [];
  // SHD_187 Lurking TIE Phantom — "can't be captured, damaged, or defeated by enemy card abilities."
  if (unit.cardId === "SHD_187") grants.push("SHD_187");
  // JTL_103 Chewbacca (Faithful First Mate) — "can't be defeated or returned to hand by enemy card
  // abilities", printed on the unit and granted to the vehicle it pilots.
  if (unit.cardId === "JTL_103" || unit.upgrades?.some(u => u.cardId === "JTL_103")) grants.push("JTL_103");
  // LAW_149 Rey (Skywalker) — "This unit can't be defeated by enemy card abilities."
  if (unit.cardId === "LAW_149") grants.push("LAW_149");
  // TWI_220 Shadowed Intentions — "can't be captured, defeated, or returned to hand by enemy card abilities."
  if (unit.upgrades?.some(u => u.cardId === "TWI_220")) grants.push("TWI_220");
  return grants;
}

/** Units enemy card abilities can't DAMAGE. */
export function UnitImmuneToEnemyDamage(unit: UnitInterface): boolean {
  return ImmunityGrants(unit).includes("SHD_187");
}

/** Units enemy card abilities can't DEFEAT. */
export function UnitImmuneToEnemyDefeat(unit: UnitInterface): boolean {
  return ImmunityGrants(unit).length > 0;
}

/** Units enemy card abilities can't CAPTURE. */
export function UnitImmuneToEnemyCapture(unit: UnitInterface): boolean {
  return ImmunityGrants(unit).some(g => g === "SHD_187" || g === "TWI_220");
}

/** Units enemy card abilities can't RETURN TO HAND. */
export function UnitImmuneToEnemyBounce(unit: UnitInterface): boolean {
  return ImmunityGrants(unit).some(g => g === "JTL_103" || g === "TWI_220");
}

/**
 * ASH_196 Gorian Shard's Corsair: "Damage dealt by friendly Underworld cards is unpreventable."
 * True when `sourceController` controls a live ASH_196 and the damage-dealing card
 * (`sourceCardId`) has the Underworld trait — checked at every prevention/Shield hook (combat and
 * DealDamageToUnit) so the damage bypasses Shield tokens and other prevention effects (e.g.
 * LOF_220 Shien Flurry).
 */
export function DamageIsUnpreventable(sourceCardId: string, sourceController: PlayerId, sourcePlayId?: string): boolean {
  if (!TraitContains(sourceCardId, "Underworld", sourceController, sourcePlayId)) return false;
  return GetUnitsForPlayer(sourceController).some(
    u => u.cardId === "ASH_196" && !Unit.FromInterface(u).LostAbilities(),
  );
}

/**
 * Puts the top card of `player`'s deck into play as a resource. Shared by every "put the top card
 * of your deck into play as a resource" card. Pass `ready` for the cards that add "and ready it".
 * Returns false when the deck is empty — the rest of such an ability still resolves.
 */
/**
 * Removes a resource from `player`'s row, preserving how many resources they have AVAILABLE.
 *
 * Resource readiness is fungible in paper: the cards sit facedown and are interchangeable, so a
 * player paying costs always arranges for the resource an effect takes away to be an exhausted
 * one. Splicing a READY resource out directly would quietly cost them an available resource that
 * a physical game never would — so when the removed one was ready, an exhausted resource is
 * readied in its place. With nothing exhausted to trade, the ready slot is genuinely lost.
 *
 * Use this for any effect that takes a resource OUT of the row without charging a cost for it
 * (returning it to hand, and so on). Cost-paying paths like Smuggle handle the same asymmetry by
 * discounting the cost instead.
 *
 * The returned resource carries the state it ACTUALLY left in: when a trade happened, the card
 * that physically departs is the exhausted one, so `ready` comes back false. Callers that hand the
 * card to another player (SHD_213 DJ returning a stolen resource) can pass it straight on.
 *
 * Returns the removed resource, or null when `playId` is not in that player's row.
 */
export function RemoveResourcePreservingReady(
  gs: GameState,
  player: PlayerId,
  playId: string,
): Resource | null {
  const pState = GetPlayer(gs, player);
  const idx = pState.resources.findIndex(r => r.playId === playId);
  if (idx === -1) return null;
  const [removed] = pState.resources.splice(idx, 1);
  if (removed.ready) {
    const exhausted = pState.resources.find(r => !r.ready);
    if (exhausted) {
      exhausted.ready = true;
      removed.ready = false; // the card handed over is the one that was exhausted
    }
  }
  return removed;
}

/**
 * SEC_008 Bail Organa (deployed) — "When you play a card from your resources: Heal 1 damage from
 * your base." Called from every place a card is played out of the resource row: Smuggle, Plot,
 * HMW_017 Osha, ASH_001 The Armorer and SHD_109 Endless Legions. A new one must call it too.
 */
export function PlayedFromResources(gs: GameState, player: PlayerId, gameLog: string[]): void {
  const leader = GetPlayer(gs, player).leader;
  if (leader.cardId !== "SEC_008" || !leader.deployed) return;
  const bail = GetUnitByPlayId(gs, leader.deployedPlayId ?? "");
  if (!bail || Unit.FromInterface(bail).LostAbilities()) return;
  HealBaseForPlayer(gs, player, 1, gameLog, "SEC_008");
}

export function ResourceTopCardOfDeck(
  gs: GameState,
  player: PlayerId,
  gameLog: string[],
  sourceCardId: string,
  opts: { ready?: boolean } = {},
): boolean {
  const pState = GetPlayer(gs, player);
  const top = pState.deck.pop();
  if (!top) {
    gameLog.push(`${CardTitle(sourceCardId)}: deck is empty — no resource put into play.`);
    return false;
  }
  pState.resources.push({
    cardId: top.cardId,
    playId: String(gs.nextPlayId++),
    owner: player,
    controller: player,
    ready: opts.ready ?? false,
    stolen: false,
  });
  gameLog.push(`${CardTitle(sourceCardId)}: put ${CardTitle(top.cardId)} into play as a${opts.ready ? " ready" : "n exhausted"} resource.`);
  return true;
}

/**
 * IC27_084 Negotiator — "On Attack/When Defeated: Resource the top card of your deck. Then, you may
 * return a friendly resource to its owner's hand." Shared by both triggers. The resource lands
 * first, unconditionally, so it is itself a legal pick for the return; the return is offered even
 * when the deck was empty.
 */
export function negotiatorResourceShuffle(
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const gs = game.currentGameState;
  ResourceTopCardOfDeck(gs, player, game.gameLog, "IC27_084");
  const resources = GetPlayer(gs, player).resources;
  if (resources.length === 0) return continuation;
  return optionalTarget("IC27_084", player, resources.map(r => r.playId),
    "Return a friendly resource to its owner's hand?", { yesLabel: "Return", continuation });
}

/**
 * "Search [player]'s deck and hand for each card with that name and discard them" (JTL_041
 * Annihilator). Every card whose TITLE matches — any printing, any subtitle — goes from their hand
 * and deck to their discard pile, each through the discard ledger, then that deck is shuffled.
 * Returns how many were discarded.
 */
export function DiscardCardsWithTitleFromHandAndDeck(
  gs: GameState,
  player: PlayerId,
  title: string,
  gameLog: string[],
  sourceCardId: string,
): number {
  const pState = GetPlayer(gs, player);
  const toDiscard = (cardId: string, from: "Hand" | "Deck") => {
    const discardPlayId = String(gs.nextPlayId++);
    pState.discard.unshift({
      cardId, playId: discardPlayId, owner: player, controller: player,
      turnDiscarded: gs.currentRound, discardEffect: "",
    });
    QueueWhenDiscardedTrigger(gs, player, cardId, discardPlayId, from);
  };
  const handMatches = pState.hand.filter(c => CardTitle(c.cardId) === title);
  pState.hand = pState.hand.filter(c => CardTitle(c.cardId) !== title);
  for (const c of handMatches) toDiscard(c.cardId, "Hand");
  if (handMatches.length > 0) QueueMigsMayfeldReaction(gs, player); // SHD_163 — a discard from HAND
  const deckMatches = pState.deck.filter(c => CardTitle(c.cardId) === title);
  pState.deck = pState.deck.filter(c => CardTitle(c.cardId) !== title);
  for (const c of deckMatches) toDiscard(c.cardId, "Deck");
  FisherYatesShuffle(pState.deck);
  const total = handMatches.length + deckMatches.length;
  gameLog.push(`${CardTitle(sourceCardId)}: discarded ${total} card(s) named ${title} from Player ${player}'s hand and deck; they shuffle their deck.`);
  return total;
}

/**
 * HMW_005 Jar Jar Binks, both sides: "deal 1 damage to a unit and heal 1 damage from a base". Any
 * unit (either side), then either base. The heal isn't conditional on the damage — with no unit in
 * play it goes straight to the base step. Ends in `continuation`.
 */
export function buildJarJarDamageAndHeal(player: PlayerId, continuation: PendingResolution | null): AbilityTargetPending {
  const healStep: AbilityTargetPending = {
    type: "ability-target",
    cardId: "HMW_005_heal",
    player,
    helperText: "Heal 1 damage from a base.",
    fromPlayIds: [],
    fromZones: ["Base"],
    continuation,
  };
  const units = AllUnits();
  if (units.length === 0) return healStep;
  return {
    type: "ability-target",
    cardId: "HMW_005_damage",
    player,
    helperText: "Deal 1 damage to a unit.",
    fromPlayIds: units.map(u => u.playId),
    continuation: healStep,
  };
}

/**
 * JTL_041 Annihilator's When Played/When Defeated offer: "You may defeat an enemy unit." Enemy
 * units — leaders included — that can be defeated by an enemy ability.
 */
export function buildAnnihilatorOffer(player: PlayerId): PendingResolution | null {
  const eligible = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !UnitImmuneToEnemyDefeat(u));
  if (eligible.length === 0) return null;
  return optionalTarget("JTL_041", player, eligible.map(u => u.playId), "Defeat an enemy unit?",
    { yesLabel: "Defeat", noLabel: "Skip" });
}

/**
 * "Discard N cards from [player]'s deck": moves up to `count` cards from the top of the deck to the
 * discard pile, firing each one's when-discarded trigger. A short deck discards what it has.
 * Returns the discarded card ids.
 */
/**
 * Discards the card `fromTop` places below the top of `player`'s deck (0 = the top card) — for
 * "look at the top N cards … discard 1 of them" (SEC_017 Sabé). Returns its cardId, or null.
 */
export function DiscardCardFromDeck(
  gs: GameState,
  player: PlayerId,
  fromTop: number,
  gameLog: string[],
  sourceCardId: string,
): string | null {
  const pState = GetPlayer(gs, player);
  const index = pState.deck.length - 1 - fromTop; // the top of the deck is the END of the array
  if (index < 0 || index >= pState.deck.length) return null;
  const [card] = pState.deck.splice(index, 1);
  const discardPlayId = String(gs.nextPlayId++);
  pState.discard.unshift({
    cardId: card.cardId,
    playId: discardPlayId,
    owner: player,
    controller: player,
    turnDiscarded: gs.currentRound,
    discardEffect: "",
  });
  QueueWhenDiscardedTrigger(gs, player, card.cardId, discardPlayId, "Deck");
  gameLog.push(`${CardTitle(sourceCardId)}: discarded ${CardTitle(card.cardId)} from player ${player}'s deck.`);
  return card.cardId;
}

export function DiscardFromTopOfDeck(
  gs: GameState,
  player: PlayerId,
  count: number,
  gameLog: string[],
  sourceCardId: string,
): string[] {
  const pState = GetPlayer(gs, player);
  const discarded: string[] = [];
  for (let i = 0; i < count; i++) {
    const top = pState.deck.pop(); // the top of the deck is the END of the array
    if (!top) break;
    const discardPlayId = String(gs.nextPlayId++);
    pState.discard.unshift({
      cardId: top.cardId,
      playId: discardPlayId,
      owner: player,
      controller: player,
      turnDiscarded: gs.currentRound,
      discardEffect: "",
    });
    QueueWhenDiscardedTrigger(gs, player, top.cardId, discardPlayId, "Deck");
    discarded.push(top.cardId);
  }
  if (discarded.length > 0) {
    gameLog.push(`${CardTitle(sourceCardId)}: discarded ${discarded.map(c => CardTitle(c)).join(", ")} from player ${player}'s deck.`);
  }
  return discarded;
}

/**
 * `player` discards one card chosen at random from their hand. Shared by every "discards a random
 * card from their hand" card (SOR_190 Lothal Insurgent, LOF_227 The Will of the Force). No-op on an
 * empty hand.
 */
export function DiscardRandomCardFromHand(
  gs: GameState,
  player: PlayerId,
  gameLog: string[],
  sourceCardId: string,
): void {
  const pState = GetPlayer(gs, player);
  if (pState.hand.length === 0) return;
  const idx = Math.floor(Math.random() * pState.hand.length);
  const [discarded] = pState.hand.splice(idx, 1);
  const discardPlayId = String(gs.nextPlayId++);
  pState.discard.push({
    cardId: discarded.cardId,
    playId: discardPlayId,
    owner: player,
    controller: player,
    turnDiscarded: gs.currentRound,
    discardEffect: "",
  });
  QueueWhenDiscardedTrigger(gs, player, discarded.cardId, discardPlayId, "Hand");
  QueueMigsMayfeldReaction(gs, player); // SHD_163 — a discard from HAND
  gameLog.push(`${CardTitle(sourceCardId)}: Player ${player} discarded ${CardTitle(discarded.cardId)} at random.`);
}

/** Records that a unit took damage this phase (e.g. ASH_188 Galvanized Leap's "was damaged this phase"). */
export function MarkUnitDamaged(gs: GameState, playId: string): void {
  gs.roundState.unitsDamagedThisPhase ??= [];
  if (!gs.roundState.unitsDamagedThisPhase.includes(playId)) {
    gs.roundState.unitsDamagedThisPhase.push(playId);
  }
}

/**
 * HMW_185 Ty Yorrick — "If a friendly ability would deal damage, you may have that ability deal that much damage
 * plus 1 instead." The ability's controller is `sourcePlayer`, or the player resolving it. Taken only against an
 * enemy target: the "may" is never worth more damage to your own unit or base.
 */
export function TyYorrickBonus(gs: GameState, sourcePlayer: PlayerId | undefined, targetController: PlayerId): number {
  const actor = sourcePlayer ?? gs.roundState.actingPlayer;
  if (actor === undefined || actor === targetController) return 0;
  return GetUnitsForPlayer(actor).filter(u => u.cardId === "HMW_185" && !Unit.FromInterface(u).LostAbilities()).length;
}

export function DealDamageToUnit(gs: GameState, cardId: string, targetPlayId: string|undefined, amount: number, withLog?: string[], sourcePlayer?: PlayerId, bypassMandoPrevention = false): void {
  if (!targetPlayId) return;
  const target = GetUnitByPlayId(gs, targetPlayId);
  if (!target) return;
  if (amount <= 0) return;
  // HMW_185 Ty Yorrick. Not on a re-issued instance: its amount already carries the bonus.
  if (!bypassMandoPrevention) amount += TyYorrickBonus(gs, sourcePlayer, target.controller);
  // ASH_150 Deadly Vulnerability: the attached unit takes twice as much damage. Applied before
  // prevention and Shield so downstream absorption sees the doubled instance.
  if (target.upgrades.some(u => u.cardId === "ASH_150")) amount *= 2;
  // Immunity to enemy card abilities: all DealDamageToUnit is ability damage (combat damage is
  // applied directly in resolveAttack, never here). Prevent unless the source is the unit's own
  // controller. `sourcePlayer` is undefined for most callers, so enemy AoE/targeted damage is
  // blocked by default; a friendly effect must pass sourcePlayer to damage its own immune unit.
  if (UnitImmuneToEnemyDamage(target) && sourcePlayer !== target.controller) {
    if (withLog) withLog.push(`${CardTitle(target.cardId)} can't be damaged by enemy card abilities.`);
    return;
  }
  // ASH_196: damage from a friendly Underworld card bypasses all prevention, including Shields.
  const unpreventable = sourcePlayer !== undefined && DamageIsUnpreventable(cardId, sourcePlayer);
  // ASH_062 The Mandalorian / SEC_101 Queen Amidala — the replacement must be offered BEFORE the
  // damage lands, but this function is synchronous and called from ~150 sites. So the instance is
  // held back verbatim in a trigger and re-issued (with bypassMandoPrevention) once its controller
  // has answered. Nothing is applied on this pass: a caller that reads the target's HP straight
  // afterwards sees it undamaged, which only ever happens on a board that actually contains a
  // protector able to pay.
  const protectors = bypassMandoPrevention || unpreventable ? [] : DamageProtectors(gs, targetPlayId);
  if (protectors.length > 0) {
    gs.triggerBag.push({
      triggerType: "damage-prevention",
      cardId: protectors[0].kind,
      fromPlayer: target.controller,
      playId: targetPlayId,
      nested: gs.triggerBag.length > 0,
      context: { sourceCardId: cardId, targetPlayId, amount, sourcePlayer },
    });
    return;
  }
  // Shien Flurry prevention applies before the Shield, so a fully-prevented hit spares the Shield.
  if (!unpreventable) amount = AbilityDamageReplacement(gs, cardId, sourcePlayer, targetPlayId, amount, withLog);
  if (!unpreventable) amount = ApplyDamagePrevention(gs, targetPlayId, amount, withLog);
  if (amount <= 0) return;
  // Shield token absorbs the entire instance of damage: prevent it and defeat one Shield token.
  const shieldIdx = unpreventable ? -1 : target.upgrades.findIndex(u => u.cardId === "SOR_T02" && !UpgradeBlanked(gs, u, target));
  if (shieldIdx !== -1) {
    MarkUpgradeDefeated(gs, target.upgrades[shieldIdx].controller as PlayerId);
    target.upgrades.splice(shieldIdx, 1);
    if (withLog) {
      withLog.push(`${CardTitle(target.cardId)}'s Shield token was defeated, preventing ${amount} damage.`);
    }
    return;
  }
  target.damage += amount;
  MarkUnitDamaged(gs, target.playId);
  if (withLog) {
    withLog.push(`${CardTitle(cardId)}: dealt ${amount} damage to ${CardTitle(target.cardId)}.`);
  }

  // Jango Fett (TWI_016): a unit dealing ability damage to an enemy unit counts as "a friendly unit
  // deals damage to an enemy unit". (Combat damage is applied in resolveAttack and hooked there.)
  // Attribute to the source unit's controller when `cardId` is a unit in play on the enemy side of
  // the target — i.e. a real friendly-vs-enemy hit, not a friendly self-damage effect.
  if (CardType(cardId) === "Unit") {
    const sourceUnit = [
      ...gs.player1.groundArena, ...gs.player1.spaceArena,
      ...gs.player2.groundArena, ...gs.player2.spaceArena,
    ].find(u => u.cardId === cardId && u.controller !== target.controller);
    if (sourceUnit) QueueJangoDamageReaction(gs, sourceUnit.controller, target.playId);
  }

  // Rancor Keeper (ASH_032), Jabba (SEC_002): "When a friendly unit is dealt damage and survives" —
  // ability damage path.
  QueueFriendlyDamagedSurvivesReactions(gs, target, amount);
  QueueSelfDamagedSurvivesReaction(gs, target);
  QueueLograyReaction(gs, target);

  // HMW_011 Darth Sidious — "when you deal 4 or more damage". `amount` here is post-prevention,
  // so a hit a Shield swallowed never reaches the threshold.
  QueueHeavyDamageReaction(gs, sourcePlayer, amount, { damagedPlayId: target.playId });
  QueueEliteSquadReaction(gs, target, amount);

  // HMW_013 Cham Syndulla — every hit that reaches here is non-combat (combat damage is applied in
  // resolveAttack), and it has landed, so it is "damage dealt" to the target's controller.
  QueueChamSyndullaReaction(gs, target.controller, { damagedPlayId: target.playId });
}

/**
 * ASH_032 Rancor Keeper: "When a friendly unit is dealt damage and survives: Deal 1 damage to any
 * number of bases. Use this ability only once each round." Queues the trigger when `damaged`
 * (already carrying its post-damage HP) belongs to a player controlling a live Rancor Keeper that
 * hasn't used the ability this round. Called after damage lands, from both the ability-damage path
 * (DealDamageToUnit) and the combat-damage path (resolveAttack).
 */
/**
 * Heals up to `amount` damage from a unit — THE unit-heal chokepoint; every heal of a unit goes
 * through here. Returns how much was actually healed (never past 0). When that is 1 or more it
 * queues the "when damage is healed from this unit" reactions (JTL_062 Silver Angel).
 */
export const UNIT_HEALED = "unit-healed";
export function HealUnit(gs: GameState, unit: UnitInterface, amount: number): number {
  const healed = Math.min(Math.max(0, amount), unit.damage);
  if (healed <= 0) return 0;
  unit.damage -= healed;
  // TWI_042 Barriss Offee reads which units were healed this phase.
  gs.currentEffects.push({ cardId: UNIT_HEALED, duration: "Phase", affectedPlayer: unit.controller, targetPlayId: unit.playId });
  // LAW_047 Baze Malbus — "When 1 or more damage is healed from this unit: You may deal that much damage
  // to a unit." The amount rides on the trigger, since the heal has already happened by the time it resolves.
  if (unit.cardId === "LAW_047" && !Unit.FromInterface(unit).LostAbilities()) {
    gs.triggerBag.push({ triggerType: "when-unit-healed", cardId: "LAW_047", fromPlayer: unit.controller, playId: unit.playId, context: { amount: healed }, nested: true });
  }
  if (unit.cardId === "JTL_062" && !Unit.FromInterface(unit).LostAbilities()) {
    gs.triggerBag.push({ triggerType: "when-unit-healed", cardId: "JTL_062", fromPlayer: unit.controller, playId: unit.playId, nested: true });
  }
  return healed;
}

/**
 * HMW_045 Logray — "When ANOTHER friendly unit that costs 3 or less is dealt damage: You may deal
 * 1 damage to an enemy unit."
 *
 * Queued from the same shared helper as the other damage reactions, so it fires wherever damage is
 * applied rather than only in combat. "Another" excludes Logray himself, who is cost 2 and would
 * otherwise trigger on his own damage; "friendly" is relative to Logray's controller.
 */
export function QueueLograyReaction(gs: GameState, damaged: Unit): void {
  const controller = damaged.controller;
  if ((CardCost(damaged.cardId) ?? 0) > 3) return;
  for (const logray of GetUnitsForPlayer(controller)) {
    if (logray.cardId !== "HMW_045" || logray.playId === damaged.playId) continue;
    if (Unit.FromInterface(logray).LostAbilities()) continue;
    gs.triggerBag.push({
      triggerType: "when-unit-takes-damage",
      cardId: "HMW_045",
      fromPlayer: controller,
      playId: logray.playId,
      nested: true,
    });
    return; // one offer however many Lograys are out
  }
}

/**
 * Units with a "When THIS unit is dealt damage and survives: …" reaction printed on themselves.
 * Unlike Rancor Keeper (which watches every friendly unit), the trigger source IS the damaged unit.
 */
const SELF_DAMAGED_SURVIVES_UNITS = new Set([
  "HMW_156", // Arena Acklay — deal 2 damage to each enemy base
  "HMW_169", // Crosshair (I've Changed) — each player draws a card
  "HMW_166", // Gungi — may discard a card to ready himself
  "HMW_211", // Tech — may exhaust a unit
]);

/**
 * Queues the damaged unit's own "when this unit is dealt damage and survives" reaction. Called from
 * every site where unit damage lands, right beside QueueRancorKeeperReaction: DealDamageToUnit,
 * AfterNonCombatUnitDamage, and both combat applications in resolveAttack. Those sites only run once
 * the damage is ON the unit (a Shield that swallowed the instance returns earlier), so "dealt" is
 * literal; "survives" is the post-damage HP, read now — a hit that defeats it is no trigger.
 */
export function QueueSelfDamagedSurvivesReaction(gs: GameState, damaged: Unit): void {
  if (!SELF_DAMAGED_SURVIVES_UNITS.has(damaged.cardId)) return;
  if (damaged.CurrentHP() <= 0 || damaged.LostAbilities()) return;
  gs.triggerBag.push({
    triggerType: "when-unit-takes-damage",
    cardId: damaged.cardId,
    fromPlayer: damaged.controller,
    playId: damaged.playId,
    nested: true,
  });
}

/**
 * Every "when a friendly unit is dealt damage and survives" reaction, queued once per damage
 * instance from each site where damage lands on a unit (both combat hits, DealDamageToUnit,
 * AfterNonCombatUnitDamage). `amount` is the damage that landed — SEC_002 deals "that much".
 */
/**
 * Combat damage only, from both combat hits:
 *   SHD_084 Phase-III Dark Trooper — "When combat damage is dealt to this unit: Give an Experience
 *     token to this unit (if it survives the damage)."
 *   SHD_250 Tarfful — "When a friendly Wookiee unit is dealt combat damage and isn't defeated: That
 *     unit deals that much damage to an enemy ground unit."
 */
export function QueueCombatDamageSurvivesReactions(gs: GameState, damaged: Unit, amount: number): void {
  if (amount <= 0 || damaged.CurrentHP() <= 0) return;
  if (damaged.cardId === "SHD_084" && !damaged.LostAbilities()) {
    GiveTokenUpgrade(gs, damaged, "SOR_T01", damaged.controller);
    GetGame()?.gameLog.push(`${CardTitle("SHD_084")}: survived combat damage — gained an Experience token.`);
  }
  if (!TraitContains(damaged.cardId, "Wookiee", damaged.controller, damaged.playId)) return;
  for (const tarfful of GetUnitsForPlayer(damaged.controller)) {
    if (tarfful.cardId !== "SHD_250" || Unit.FromInterface(tarfful).LostAbilities()) continue;
    gs.triggerBag.push({ triggerType: "when-unit-takes-damage", cardId: "SHD_250", fromPlayer: damaged.controller, playId: damaged.playId, nested: true, context: { amount } });
  }
}

export function QueueFriendlyDamagedSurvivesReactions(gs: GameState, damaged: Unit, amount: number): void {
  QueueRancorKeeperReaction(gs, damaged);
  QueueJabbaDamagedReaction(gs, damaged, amount);
}

/**
 * SEC_002 Jabba the Hutt (deployed) — "When ANOTHER friendly unit is dealt damage and survives: You
 * may have that unit deal that much damage to an enemy unit. Use this ability only once each round."
 * The once-per-round marker is set when the ability is used, so a decline leaves it available.
 */
function QueueJabbaDamagedReaction(gs: GameState, damaged: Unit, amount: number): void {
  if (amount <= 0 || damaged.CurrentHP() <= 0) return;
  const controller = damaged.controller;
  const leader = GetPlayer(gs, controller).leader;
  if (leader.cardId !== "SEC_002" || !leader.deployed || damaged.playId === leader.deployedPlayId) return;
  const jabba = GetUnitByPlayId(gs, leader.deployedPlayId ?? "");
  if (!jabba || Unit.FromInterface(jabba).LostAbilities()) return;
  if (gs.currentEffects.some(e => e.cardId === JABBA_USED_THIS_ROUND && e.affectedPlayer === controller)) return;
  gs.triggerBag.push({
    triggerType: "when-unit-takes-damage", cardId: "SEC_002", fromPlayer: controller,
    playId: damaged.playId, nested: true, context: { amount },
  });
}

/** SEC_002 Jabba the Hutt (deployed) — his once-each-round reaction has been used. */
export const JABBA_USED_THIS_ROUND = "SEC_002_usedThisRound";

export function QueueRancorKeeperReaction(gs: GameState, damaged: Unit): void {
  if (damaged.CurrentHP() <= 0) return; // must survive
  const controller = damaged.controller;
  const keeper = GetUnitsForPlayer(controller).find(u => u.cardId === "ASH_032");
  if (!keeper) return;
  if (Unit.FromInterface(keeper).LostAbilities()) return;
  const usedThisRound = gs.currentEffects.some(
    e => e.cardId === "ASH_032_usedThisRound" && e.affectedPlayer === controller,
  );
  if (usedThisRound) return;
  gs.triggerBag.push({ triggerType: "when-unit-takes-damage", cardId: "ASH_032", fromPlayer: controller, playId: damaged.playId, nested: true });
}

/**
 * Generic "when your base is dealt damage" dispatch (WhenBaseDamagedContext). Base damage is not
 * centralized — every call site that increments a base's damage total calls this immediately
 * after, so any card with a "When your base is dealt damage" reaction (currently only ASH_204
 * Blade Three) hooks in without each site needing its own per-card check. One trigger per
 * instance of damage applied (not per point) — call this once per application site regardless of
 * `amount`, mirroring how QueueRancorKeeperReaction/QueueJangoDamageReaction fire once per hit.
 */
/**
 * HMW_011 Darth Sidious — "When you deal 4 or more damage to a unit or a base: …"
 *
 * The threshold is ONE INSTANCE of 4+ damage, not a running total, and the actor is the PLAYER,
 * so this is queued from every site where damage lands and a source can be established:
 * both combat applications in resolveAttack, DealDamageToUnit and DealDamageToBase.
 *
 * ⚠ `sourcePlayer` is optional on both damage helpers and undefined for most callers, so it falls
 * back to `roundState.actingPlayer` — during your own action, damage your cards deal is damage you
 * dealt. Combat passes the controller explicitly and never needs the fallback.
 *
 * Fires for the LEADER side (undeployed and ready, since exhausting it is the cost) or the
 * DEPLOYED side (a unit in play, which pays nothing).
 */
export function QueueHeavyDamageReaction(
  gs: GameState,
  sourcePlayer: PlayerId | undefined,
  amount: number,
  hit: { damagedPlayId?: string; damagedBasePlayer?: PlayerId },
): void {
  if (amount < 4) return;
  const actor = sourcePlayer ?? gs.roundState.actingPlayer;
  if (actor === undefined) return;
  const pState = actor === 1 ? gs.player1 : gs.player2;
  const deployedUnit = [...pState.groundArena, ...pState.spaceArena].find(u => u.cardId === "HMW_011" && !Unit.FromInterface(u).LostAbilities());
  const leaderSide = pState.leader.cardId === "HMW_011" && !pState.leader.deployed && pState.leader.ready;
  if (!leaderSide && !deployedUnit) return;
  gs.triggerBag.push({
    triggerType: "dealt-heavy-damage",
    cardId: "HMW_011",
    fromPlayer: actor,
    // Which SIDE triggered, decided now. The deployed side pays nothing, so it still resolves if
    // Sidious dies before the bag drains — an already-triggered ability does not un-trigger, and
    // Operation Cinder (which can kill him with the very damage that triggered this) makes that
    // an ordinary case rather than a corner one.
    ...(deployedUnit && { playId: deployedUnit.playId }),
    context: { amount, ...hit },
    nested: true,
  });
}

/**
 * HMW_013 Cham Syndulla — "When non-combat damage is dealt to a friendly unit or base: You may
 * exhaust this leader (deployed: no cost). If you do, deal 1 damage to an enemy unit or base."
 *
 * Keyed on the VICTIM's controller — who dealt the damage is irrelevant, and your own card damaging
 * your own unit counts. Called only from non-combat paths, and only once the damage has actually
 * landed (a Shield that swallowed the instance returns earlier), so "dealt" is literal.
 * One trigger per damaged unit or base, not per point and not per effect.
 *
 * Fires for the LEADER side (undeployed and ready, since exhausting it is the cost) or the DEPLOYED
 * side (a unit in play, which pays nothing).
 */
export function QueueChamSyndullaReaction(
  gs: GameState,
  victim: PlayerId,
  hit: { damagedPlayId?: string; damagedBasePlayer?: PlayerId },
): void {
  const pState = GetPlayer(gs, victim);
  const deployedUnit = [...pState.groundArena, ...pState.spaceArena]
    .find(u => u.cardId === "HMW_013" && !Unit.FromInterface(u).LostAbilities());
  const leaderSide = pState.leader.cardId === "HMW_013" && !pState.leader.deployed && pState.leader.ready
    && !LeaderAbilitiesIgnored();
  if (!leaderSide && !deployedUnit) return;
  gs.triggerBag.push({
    triggerType: "non-combat-damage",
    cardId: "HMW_013",
    fromPlayer: victim,
    ...(deployedUnit && { playId: deployedUnit.playId }), // playId present ⇔ the deployed side
    context: hit,
    nested: true,
  });
}

/**
 * Everything that runs once non-combat damage has actually landed on a unit, for the paths that
 * write `damage` themselves instead of going through DealDamageToUnit (spread, indirect, and the
 * few cards that apply unpreventable damage directly).
 */
export function AfterNonCombatUnitDamage(
  gs: GameState,
  target: UnitInterface,
  amount: number,
  sourcePlayer?: PlayerId,
): void {
  MarkUnitDamaged(gs, target.playId);
  QueueFriendlyDamagedSurvivesReactions(gs, Unit.FromInterface(target), amount);
  QueueSelfDamagedSurvivesReaction(gs, Unit.FromInterface(target));
  QueueLograyReaction(gs, Unit.FromInterface(target));
  QueueHeavyDamageReaction(gs, sourcePlayer, amount, { damagedPlayId: target.playId });
  QueueEliteSquadReaction(gs, target, amount);
  QueueChamSyndullaReaction(gs, target.controller, { damagedPlayId: target.playId });
}

export function QueueWhenBaseDamagedReaction(gs: GameState, targetPlayer: PlayerId, amount: number): void {
  if (amount <= 0) return;
  const reactive = GetUnitsForPlayer(targetPlayer).filter(
    u => (u.cardId === "ASH_204" || u.cardId === "LOF_252") && !Unit.FromInterface(u).LostAbilities(),
  );
  for (const u of reactive) {
    gs.triggerBag.push({
      triggerType: "when-base-damaged",
      cardId: u.cardId,
      fromPlayer: targetPlayer,
      playId: u.playId,
      context: { sourcePlayer: targetPlayer, damageTaken: amount },
      nested: true,
    });
  }
}

/**
 * TWI_016 Jango Fett: "When a friendly unit deals damage to an enemy unit: You may exhaust this
 * leader (deployed: no cost). If you do, exhaust that enemy unit." Queues the optional reaction when
 * a unit controlled by `sourceController` deals damage to `damagedPlayId` (an enemy unit). The
 * damaged unit rides on the trigger's `playId`. Fires for either the leader side (undeployed, ready)
 * or the deployed side (a TWI_016 unit in play). Shared by the combat and ability damage paths.
 */
export function QueueJangoDamageReaction(gs: GameState, sourceController: PlayerId, damagedPlayId: string): void {
  const pState = sourceController === 1 ? gs.player1 : gs.player2;
  const leaderSide = pState.leader.cardId === "TWI_016" && !pState.leader.deployed && pState.leader.ready;
  const deployedSide = [...pState.groundArena, ...pState.spaceArena].some(u => u.cardId === "TWI_016" && !Unit.FromInterface(u).LostAbilities());
  if (!leaderSide && !deployedSide) return;
  gs.triggerBag.push({ triggerType: "when-unit-deals-damage", cardId: "TWI_016", fromPlayer: sourceController, playId: damagedPlayId, nested: true });
}

/** Builds a pending where the opponent of `player` chooses one of their own units to defeat. */
export function chooseAndDefeatUnit(
  cardId: string,
  player: PlayerId,
  includeLeaders: boolean,
  continuation: PendingResolution | null = null,
): AbilityTargetPending | null {
  const game = GetGame();
  if (!game) throw new Error("Game not found in chooseAndDefeatUnit");
  const opponent = GetOtherPlayer(player);
  // The opponent makes the choice, and may pick a unit that can't be defeated: then nothing happens.
  const opponentUnits = GetUnitsForPlayer(opponent);
  const eligible = includeLeaders ? opponentUnits : opponentUnits.filter(u => !IsLeaderUnit(u));
  if (eligible.length === 0) return null;
  return {
    type: "ability-target",
    cardId,
    player: opponent,
    fromPlayIds: eligible.map(u => u.playId),
    continuation,
  };
}

/**
 * Builds an ability-option → ability-target pending for "you may do X to a target" effects.
 * Only use when onYes is a target-selection step. Cases where onYes has inline effects
 * (no target needed) remain hand-written.
 */
/**
 * TWI_198 Enfys Nest (Champion of Justice) (When Played/On Attack) — "You may return an enemy
 * non-leader unit with less power than this unit to its owner's hand."
 */
export function EnfysNest198Offer(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): AbilityOptionPending | null {
  const self = selfPlayId ? AllUnits().find(u => u.playId === selfPlayId) : undefined;
  if (!self) return null;
  const myPower = Unit.FromInterface(self).CurrentPower();
  const weaker = GetUnitsForPlayer(player === 1 ? 2 : 1).filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyBounce(u)
    && Unit.FromInterface(u).CurrentPower() < myPower);
  if (weaker.length === 0) return null;
  return optionalTarget("TWI_198", player, weaker.map(u => u.playId), "Return an enemy unit with less power to its owner's hand?", { yesLabel: "Return", continuation });
}

/**
 * JTL_154 Profundity (When Played/When Defeated) — "Choose a player. They discard a card from their
 * hand. Then, if they have more cards in their hand than you, they discard a card from their hand."
 */
export function ProfundityChoice(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  return {
    type: "choose-one", cardId: "JTL_154", player,
    options: [{ id: "opponent", label: "Your opponent discards" }, { id: "self", label: "You discard" }],
    continuation,
  };
}

/**
 * LOF_137 Savage Opress (When Played/When Defeated) — "You may use the Force. If you don't, deal 9
 * damage to your base." With no Force token there is no choice: the 9 damage is dealt now.
 */
export function SavageOpressChoice(player: PlayerId, sourcePlayId: string | undefined, continuation: PendingResolution | null): PendingResolution | null {
  if (!HasTheForce(player)) {
    DealDamageToBase(GetGameState(), player, 9);
    GetGame()?.gameLog.push(`${CardTitle("LOF_137")}: no Force — 9 damage to Player ${player}'s base.`);
    return continuation;
  }
  return { type: "ability-option", cardId: "LOF_137", player, sourcePlayId, helperText: "Use the Force? If you don't, deal 9 damage to your base.", yesLabel: "Use the Force", noLabel: "Take 9", continuation };
}

/** SEC_031 Nute Gunray (When Played/On Attack) — "You may give another friendly Official unit Sentinel for this phase." */
export function NuteGunrayOffer(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): PendingResolution | null {
  const officials = GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId && TraitContains(u.cardId, "Official", player, u.playId));
  if (officials.length === 0) return continuation;
  return optionalTarget("SEC_031", player, officials.map(u => u.playId), "Give another friendly Official unit Sentinel for this phase?", { yesLabel: "Give Sentinel", continuation });
}

/**
 * TS26_35 Ahsoka's Lightsabers (granted On Attack/When Defeated) — "You may give a Shield token to an enemy
 * unit. If you do, the next event you play this phase costs 2 resources less."
 */
export function AhsokasLightsabersOffer(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const enemies = GetUnitsForPlayer(player === 1 ? 2 : 1);
  if (enemies.length === 0) return null;
  return optionalTarget("TS26_35", player, enemies.map(u => u.playId), "Give a Shield token to an enemy unit (your next event this phase costs 2 less)?", { yesLabel: "Give Shield", continuation });
}

/** LOF_191 BD-1 — "While this unit is in play, the chosen unit gets +1/+0 and gains Saboteur." `value` holds BD-1's playId. */
export function BD1GrantActive(effect: { cardId: string; value?: unknown }): boolean {
  if (effect.cardId !== "LOF_191") return false;
  const bd1 = AllUnits().find(u => u.playId === String(effect.value) && u.cardId === "LOF_191");
  return !!bd1 && !Unit.FromInterface(bd1).LostAbilities();
}

/**
 * SEC_143 The Elite Squad — "When damage is dealt to this unit: You may deal 2 damage to another unique unit."
 * Queued wherever damage lands on a unit (ability or combat). It fires even if that damage defeats it.
 */
export function QueueEliteSquadReaction(gs: GameState, target: UnitInterface, amount: number): void {
  if (amount <= 0 || target.cardId !== "SEC_143" || Unit.FromInterface(target).LostAbilities()) return;
  gs.triggerBag.push({ triggerType: "when-unit-takes-damage", cardId: "SEC_143", fromPlayer: target.controller, playId: target.playId, nested: true });
}

/** SEC_143 The Elite Squad — the offer, from its When Played and its damage reaction. */
export function EliteSquadOffer(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): PendingResolution | null {
  const uniques = AllUnits().filter(u => u.playId !== selfPlayId && CardIsUnique(u.cardId));
  if (uniques.length === 0) return continuation;
  return optionalTarget("SEC_143", player, uniques.map(u => u.playId), "Deal 2 damage to another unique unit?", { yesLabel: "Deal 2", continuation });
}

/**
 * TS26_63 Rex's DC-17s — attached unit gains "When an enemy unit readies during the action phase: Ready this unit.
 * Use this ability only once each round." Called from ReadyUnit, the unit-readying chokepoint.
 */
function RexDC17sReact(gs: GameState, readied: { playId: string }): void {
  if (gs.gamePhase !== "ActionPhase") return;
  const readiedUnit = AllUnits().find(u => u.playId === readied.playId);
  if (!readiedUnit) return;
  for (const host of GetUnitsForPlayer(readiedUnit.controller === 1 ? 2 : 1)) {
    if (host.ready || !host.upgrades.some(u => u.cardId === "TS26_63") || Unit.FromInterface(host).LostAbilities()) continue;
    if (gs.currentEffects.some(e => e.cardId === "TS26_63_used" && e.targetPlayId === host.playId)) continue;
    gs.currentEffects.push({ cardId: "TS26_63_used", duration: "Round", affectedPlayer: host.controller, targetPlayId: host.playId });
    if (ReadyUnit(gs, host)) GetGame()?.gameLog.push(`${CardTitle("TS26_63")}: ${CardTitle(host.cardId)} readied as an enemy unit readied.`);
  }
}

/** LOF_185 Baylan Skoll — the units he may return: non-leader, cost 4 or less, and not immune to an enemy bounce. */
export function BaylanTargets(player: PlayerId): UnitInterface[] {
  return AllUnits().filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 4
    && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
}

/** HMW_222 / HMW_236 — "You may return an upgrade that costs 3 or less to its owner's hand." */
export function CheapUpgradeBounceOffer(cardId: string, player: PlayerId): PendingResolution | null {
  const gs = GetGameState();
  const cheap = [...AllUnits().flatMap(u => u.upgrades), ...(gs.player1.base.upgrades ?? []), ...(gs.player2.base.upgrades ?? [])]
    .filter(u => (CardCost(u.cardId) ?? 0) <= 3);
  if (cheap.length === 0) return null;
  return optionalTarget(cardId, player, cheap.map(u => u.playId), "Return an upgrade that costs 3 or less to its owner's hand?", { yesLabel: "Return" });
}

/**
 * Exhausts a unit as the effect of a card ability — the one path for "exhaust a unit" effects, so that LOF_040
 * Kylo Ren's Lightsaber ("If attached unit is a Force unit, it gains: 'This unit can't be exhausted by enemy card
 * abilities.'") can refuse. `sourcePlayer` is the ability's controller (else the player resolving it). Attack
 * exhausts and a unit exhausting itself to pay a cost do not come through here. False when nothing happened.
 */
export function ExhaustUnitByAbility(
  unit: { playId: string; cardId: string; controller: PlayerId; ready: boolean; upgrades: Array<{ cardId: string }> },
  sourcePlayer?: PlayerId,
): boolean {
  const actor = sourcePlayer ?? GetGame()?.currentGameState.roundState.actingPlayer;
  if (actor !== undefined && actor !== unit.controller && unit.upgrades.some(u => u.cardId === "LOF_040")
      && TraitContains(unit.cardId, "Force", unit.controller, unit.playId) && !Unit.FromInterface(unit as UnitInterface).LostAbilities()) {
    GetGame()?.gameLog.push(`${CardTitle("LOF_040")}: ${CardTitle(unit.cardId)} can't be exhausted by enemy card abilities.`);
    return false;
  }
  unit.ready = false;
  return true;
}

/** LOF_211 Dooku (It Is Too Late) — "Each friendly unit with Hidden can't be attacked for this phase." */
export const LOF_211_UNATTACKABLE = "LOF_211_unattackable";

/** SHD_171 Covetous Rivals (When Played/On Attack) — "You may deal 2 damage to a unit with a Bounty." */
export function CovetousRivalsOffer(player: PlayerId, continuation: PendingResolution | null): AbilityOptionPending | null {
  const bountied = AllUnits().filter(u => CountBounties(u.cardId, u.playId, u.controller) > 0);
  if (bountied.length === 0) return null;
  return optionalTarget("SHD_171", player, bountied.map(u => u.playId), "Deal 2 damage to a unit with a Bounty?", { yesLabel: "Deal 2", continuation });
}

/**
 * SHD_191 Xanadu Blood (When Played/On Attack) — "You may return another friendly non-leader Underworld
 * unit to its owner's hand. If you do, exhaust an enemy unit or resource." Step 1 is the bounce.
 */
export function XanaduBloodOffer(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): AbilityOptionPending | null {
  const bounceable = GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId && !IsLeaderUnit(u)
    && TraitContains(u.cardId, "Underworld", player, u.playId));
  if (bounceable.length === 0) return null;
  return optionalTarget("SHD_191", player, bounceable.map(u => u.playId),
    "Return another friendly Underworld unit to hand to exhaust an enemy unit or resource?", { yesLabel: "Return", sourcePlayId: selfPlayId, continuation });
}

/**
 * HMW_077 Boss Nass (When Played/On Attack) — "You may defeat a Shield token on a friendly Gungan
 * unit. If you do, create a Beast token and give a Shield token to it." The player picks the
 * Gungan; null when no friendly Gungan holds a Shield, so nothing is asked.
 */
export function BossNassOffer(player: PlayerId, continuation: PendingResolution | null): AbilityOptionPending | null {
  const hosts = GetUnitsForPlayer(player).filter(u =>
    u.upgrades.some(x => x.cardId === "SOR_T02") && TraitContains(u.cardId, "Gungan", player, u.playId));
  if (hosts.length === 0) return null;
  return optionalTarget("HMW_077", player, hosts.map(u => u.playId),
    "Defeat a Shield token on a friendly Gungan to create a shielded Beast?", { yesLabel: "Swap", continuation });
}

/**
 * HMW_057 Boss Lyonie (When Played/On Attack) — "You may choose a token upgrade attached to ANOTHER
 * unit. Give another one of those tokens to that unit." The choice is the token (an upgrade play id),
 * since a unit can carry a Shield and an Experience and the player decides which to copy. Identical
 * tokens on one unit are one choice. Either side's units count; Lyonie's own tokens do not.
 * Null when there is no such token, so nothing is asked.
 */
export function BossLyonieOffer(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): AbilityOptionPending | null {
  const choices: string[] = [];
  for (const unit of AllUnits()) {
    if (unit.playId === selfPlayId) continue;
    const seen = new Set<string>();
    for (const upg of unit.upgrades) {
      if (!IsTokenUpgrade(upg.cardId) || seen.has(upg.cardId)) continue;
      seen.add(upg.cardId);
      choices.push(upg.playId);
    }
  }
  if (choices.length === 0) return null;
  return optionalTarget("HMW_057", player, choices,
    "Give another one of a token upgrade on another unit to that unit?", { yesLabel: "Copy a token", sourcePlayId: selfPlayId, continuation });
}

export function optionalTarget(
  cardId: string,
  player: PlayerId,
  fromPlayIds: string[],
  helperText: string,
  opts: {
    yesLabel?: string;
    noLabel?: string;
    sourcePlayId?: string;
    continuation?: PendingResolution | null;
  } = {},
): AbilityOptionPending {
  return {
    type: "ability-option",
    cardId,
    player,
    sourcePlayId: opts.sourcePlayId,
    helperText,
    yesLabel: opts.yesLabel ?? "Yes",
    noLabel: opts.noLabel ?? "Skip",
    onYes: {
      type: "ability-target",
      cardId,
      player,
      // Carried through to the target step: an ability whose effect acts on its own source
      // ("…this unit gets +2/+0") has no other way to find it once the option is answered.
      sourcePlayId: opts.sourcePlayId,
      fromPlayIds,
      continuation: opts.continuation ?? null,
    } satisfies AbilityTargetPending,
    continuation: opts.continuation ?? null,
  } satisfies AbilityOptionPending;
}

/**
 * "You may pay 1 resource. If you do, <effect>." — a whole family of LAW cards (Boba Fett LAW_214,
 * Shield Drive Outfitter, Dogged Pursuers, Hidden Hand Supplier…) share this exact opening.
 *
 * Builds only the offer; the payment and the "if you do" half live together in the engine's
 * `_pay1` option handler, so the resource can never be spent without the effect following. Returns
 * null when the player cannot afford it — the ability then simply does not trigger, which is also
 * why the affordability test counts Credit tokens alongside ready resources.
 */
export function optionalPayResource(
  cardId: string,
  player: PlayerId,
  helperText: string,
  opts: { sourcePlayId?: string; continuation?: PendingResolution | null } = {},
): AbilityOptionPending | null {
  const gs = GetGameState();
  const p = player === 1 ? gs.player1 : gs.player2;
  const spendable = p.resources.filter(r => r.ready).length + UsableCreditTokens(gs, player);
  if (spendable < 1) return null;
  return {
    type: "ability-option",
    cardId: `${cardId}_pay1`,
    player,
    sourcePlayId: opts.sourcePlayId,
    helperText,
    yesLabel: "Pay 1",
    noLabel: "Skip",
    onYes: null, // the engine pays and builds the follow-up, so it cannot be split apart
    continuation: opts.continuation ?? null,
  } satisfies AbilityOptionPending;
}

/** Builds a simple ability-target pending for mandatory target-selection effects. */
/**
 * Chains `times` independent target prompts for one ability — "For each X, <do something>
 * to a unit" (the TS26 bases).
 *
 * Deliberately a chain rather than a single multi-select: each iteration chooses "a unit"
 * on its own, so the same unit may legally be picked every time. A multi-select would force
 * distinct targets. Built inside-out, so the innermost prompt carries `continuation`.
 */
export function repeatTargetPrompt(
  cardId: string,
  player: PlayerId,
  fromPlayIds: string[],
  times: number,
  continuation: PendingResolution | null = null,
): PendingResolution | null {
  if (times <= 0 || fromPlayIds.length === 0) return continuation;
  let chain: PendingResolution | null = continuation;
  for (let i = 0; i < times; i++) chain = mandatoryTarget(cardId, player, fromPlayIds, chain);
  return chain;
}

/**
 * repeatTargetPrompt's optional twin — "For each X, you MAY <do something> to a unit"
 * (TS26_11 Executioner's Arena). Each repetition is declined or accepted on its own.
 */
export function repeatOptionalTargetPrompt(
  cardId: string,
  player: PlayerId,
  fromPlayIds: string[],
  times: number,
  helperText: string,
  opts: { yesLabel?: string; noLabel?: string } = {},
  continuation: PendingResolution | null = null,
): PendingResolution | null {
  if (times <= 0 || fromPlayIds.length === 0) return continuation;
  let chain: PendingResolution | null = continuation;
  for (let i = 0; i < times; i++) {
    chain = optionalTarget(cardId, player, fromPlayIds, helperText, { ...opts, continuation: chain });
  }
  return chain;
}

/**
 * IC27_127 Act of Aggression — "Give a friendly unit +3/+0 and Overwhelm for this phase." Built
 * once the optional damage has resolved, so a friendly unit that damage defeated is never offered.
 */
export function buildActOfAggressionBuff(player: PlayerId): AbilityTargetPending | null {
  const friendly = GetUnitsForPlayer(player).filter(u => Unit.FromInterface(u).CurrentHP() > 0);
  if (friendly.length === 0) return null;
  return mandatoryTarget("IC27_127_buff", player, friendly.map(u => u.playId));
}

export function mandatoryTarget(
  cardId: string,
  player: PlayerId,
  fromPlayIds: string[],
  continuation: PendingResolution | null = null,
): AbilityTargetPending {
  return {
    type: "ability-target",
    cardId,
    player,
    fromPlayIds,
    continuation,
  } satisfies AbilityTargetPending;
}

/**
 * mandatoryTarget over units in play. Use it for a prompt that can be queued behind another
 * ability — a When Defeated waiting on a Bounty — which may defeat the units it was built from.
 */
export function mandatoryUnitTarget(
  cardId: string,
  player: PlayerId,
  fromPlayIds: string[],
  continuation: PendingResolution | null = null,
): AbilityTargetPending {
  return { ...mandatoryTarget(cardId, player, fromPlayIds, continuation), unitsInPlay: true };
}

/**
 * Darth Nihilus (SEC_244) "Deal 3 damage to the unit with the least remaining HP among other
 * units. (If multiple units are tied, choose one.) If it's a non-Vehicle unit, give an Experience
 * token to this unit." Shared by his When Played and his On Attack.
 *
 * "Other units" spans both players — a friendly unit can be the lowest and is a legal target.
 * The tie clause is why this is a target prompt rather than an auto-resolve: only the units tied
 * at the minimum remaining HP are offered, so the player picks among equals and nothing else.
 * Returns `continuation` unchanged when Nihilus is the only unit in play.
 */
export function buildNihilusAbility(
  player: PlayerId,
  selfPlayId: string | undefined,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const others = AllUnits().filter(u => u.playId !== selfPlayId);
  if (others.length === 0) return continuation;
  const lowest = Math.min(...others.map(u => Unit.FromInterface(u).CurrentHP()));
  const tied = others.filter(u => Unit.FromInterface(u).CurrentHP() === lowest);
  return {
    type: "ability-target",
    cardId: "SEC_244",
    player,
    sourcePlayId: selfPlayId,
    fromPlayIds: tied.map(u => u.playId),
    continuation,
  } satisfies AbilityTargetPending;
}

/**
 * Vaneé (LOF_082) "You may defeat an Experience token on a friendly unit.
 * If you do, give an Experience token to a friendly unit." Shared by When Played and On Attack.
 * Returns `continuation` unchanged when no friendly unit carries an Experience token.
 */
export function buildVaneeAbility(
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const friendly = GetUnitsForPlayer(player);
  const withXp = friendly
    .filter(u => u.upgrades.some(up => up.cardId === "SOR_T01"))
    .map(u => u.playId);
  if (withXp.length === 0) return continuation;
  return {
    type: "ability-option",
    cardId: "LOF_082",
    player,
    helperText: "Defeat an Experience token on a friendly unit, then give one to a friendly unit?",
    yesLabel: "Yes",
    noLabel: "Skip",
    onYes: {
      type: "ability-target",
      cardId: "LOF_082_defeat",
      player,
      fromPlayIds: withXp,
      continuation: {
        type: "ability-target",
        cardId: "LOF_082_give",
        player,
        fromPlayIds: friendly.map(u => u.playId),
        continuation,
      },
    },
    continuation,
  } satisfies AbilityOptionPending;
}

/**
 * "You may take control of an upgrade matching `upgradeFilter` on a unit and attach it to a
 * different eligible unit." Shared take-control mechanic (Hondo JTL_056 On Attack; Shuttle ST-149
 * JTL_242 When Played/When Defeated). Two-step resolution is handled by the generic
 * "take-control-upgrade" / "take-control-unit" dispatch cases.
 * Returns `continuation` unchanged when no matching upgrade is in play.
 */
export function buildTakeControlOfUpgrade(
  cardId: string,
  player: PlayerId,
  upgradeFilter: (upg: { cardId: string }) => boolean,
  helperText: string,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const movable = AllUnits().flatMap(u =>
    u.upgrades.filter(upgradeFilter).map(upg => upg.playId));
  if (movable.length === 0) return continuation;
  return {
    type: "ability-option",
    cardId,
    player,
    helperText,
    yesLabel: "Move upgrade",
    noLabel: "Skip",
    onYes: {
      type: "ability-target",
      cardId: "take-control-upgrade",
      player,
      fromPlayIds: movable,
      continuation,
    },
    continuation,
  } satisfies AbilityOptionPending;
}

/**
 * "You may attach an upgrade on a unit to another eligible unit controlled by the SAME player"
 * (SHD_064 Survivors' Gauntlet, When Played and On Attack).
 *
 * The sibling of buildTakeControlOfUpgrade, but a pure relocation: the upgrade never changes
 * controller, and its destination must be a unit its current holder's controller controls. Only
 * upgrades that actually have somewhere legal to go are offered, so the prompt can't dead-end.
 * Resolved by the "move-upgrade-source" / "move-upgrade-dest" dispatch cases.
 */
export function buildMoveUpgradeSameController(
  cardId: string,
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game) throw new Error("Game not found in buildMoveUpgradeSameController");
  const movable = AllUnits().flatMap(holder =>
    holder.upgrades
      .filter(upg => MoveUpgradeDestinations(upg.cardId, holder).length > 0)
      .map(upg => upg.playId));
  if (movable.length === 0) return continuation;
  return {
    type: "ability-option",
    cardId,
    player,
    helperText: "Move an upgrade to another eligible unit controlled by the same player?",
    yesLabel: "Move upgrade",
    noLabel: "Skip",
    onYes: {
      type: "ability-target",
      cardId: "move-upgrade-source",
      player,
      fromPlayIds: movable,
      continuation,
    } satisfies AbilityTargetPending,
    continuation,
  } satisfies AbilityOptionPending;
}

/**
 * Where an upgrade currently on `holder` may be moved: units the HOLDER'S controller controls
 * (never the holder itself) that the upgrade is allowed to attach to. Shared by the eligibility
 * filter above and the two resolution steps, so what is offered and what is accepted agree.
 */
export function MoveUpgradeDestinations(upgradeCardId: string, holder: UnitInterface): string[] {
  const game = GetGame();
  if (!game) return [];
  const owner = holder.controller;
  const eligible = new Set(UpgradeEligibleTargets(upgradeCardId, game.currentGameState, owner));
  return GetUnitsForPlayer(owner)
    .filter(u => u.playId !== holder.playId && eligible.has(u.playId))
    .map(u => u.playId);
}

/** U-Wing Lander: the friendly VEHICLE units (never the holder) an upgrade on `holder` may move to. */
export function VehicleUpgradeDestinations(upgradeCardId: string, holder: UnitInterface): string[] {
  const game = GetGame();
  if (!game) return [];
  const eligible = new Set(UpgradeEligibleTargets(upgradeCardId, game.currentGameState, holder.controller));
  return GetUnitsForPlayer(holder.controller)
    .filter(u => u.playId !== holder.playId && eligible.has(u.playId) && TraitContains(u.cardId, "Vehicle", u.controller, u.playId))
    .map(u => u.playId);
}

export interface SearchDeckFilter {
  type?: string;
  aspect?: string;
  trait?: string;
  keyword?: string;
  maxCost?: number;
  /** "a card named X" — matched on title alone, so every printing counts. */
  title?: string;
  /** "a non-unit card" (SHD_222 Enticing Reward). */
  notType?: string;
  /** "a Bounty Hunter, Item, or Transport card" — any one of these traits (SHD_127 Commission). */
  anyTrait?: string[];
  /** "a unit that shares an aspect with a friendly unit" — any one of these aspects (LAW_145 R2-D2). */
  anyAspect?: string[];
}

export interface SearchDeckOpts {
  filter?: SearchDeckFilter;
  dontReveal?: boolean;
  maxChoices?: number;
  maxCombinedCost?: number;
  costModifier?: 'free' | number;
  /** With action "discard": the discarded card may be played from the discard for free this phase. */
  freePlayFromDiscard?: boolean;
  continuation?: PendingResolution | null;
}

/**
 * Builds a DeckSearchPending for any deck-search effect.
 * topN = -1 searches the entire deck. Returns null if the deck is empty or no cards pass the filter.
 */
export function searchDeck(
  cardId: string,
  player: PlayerId,
  topN: number,
  action: "draw" | "play" | "scry" | "discard" | "resource",
  opts?: SearchDeckOpts,
): DeckSearchPending | null {
  const game = GetGame();
  if (!game) throw new Error("Game not found in searchDeck");
  const gs = game.currentGameState;
  const deck = player === 1 ? gs.player1.deck : gs.player2.deck;
  if (deck.length === 0) return null;

  // ASH_084 Arcana Star Map — "search twice that number of cards instead", once per Map.
  const maps = GetUnitsForPlayer(player).flatMap(u => u.upgrades).filter(u => u.cardId === "ASH_084").length;
  const n = topN === -1 ? deck.length : Math.min(topN * 2 ** maps, deck.length);
  const slice = deck.slice(-n);
  const topCards = slice.map((c, i) => ({ tempId: `${i}`, cardId: c.cardId }));

  const filter = opts?.filter;
  let eligibleChoices: Array<{ tempId: string; cardId: string; cost: number }>;

  if (filter) {
    eligibleChoices = topCards
      .filter(c => {
        if (filter.type && CardType(c.cardId) !== filter.type) return false;
        if (filter.aspect && !CardAspects(c.cardId).includes(filter.aspect)) return false;
        if (filter.trait && !TraitContains(c.cardId, filter.trait, player)) return false;
        if (filter.keyword && !HasKeyword(c.cardId, filter.keyword)) return false;
        if (filter.maxCost !== undefined && (CardCost(c.cardId) ?? 0) > filter.maxCost) return false;
        if (filter.title !== undefined && CardTitle(c.cardId) !== filter.title) return false;
        if (filter.notType && CardType(c.cardId) === filter.notType) return false;
        if (filter.anyTrait && !filter.anyTrait.some(t => TraitContains(c.cardId, t, player))) return false;
        if (filter.anyAspect && !CardAspects(c.cardId).some(a => filter.anyAspect!.includes(a))) return false;
        return true;
      })
      .map(c => ({ ...c, cost: CardCost(c.cardId) ?? 0 }));

    if (eligibleChoices.length === 0) {
      game.gameLog.push(`${CardTitle(cardId)}: no eligible cards in top ${n}.`);
      return null;
    }
  } else {
    eligibleChoices = topCards.map(c => ({ ...c, cost: CardCost(c.cardId) ?? 0 }));
  }

  return {
    type: "deck-search",
    cardId,
    player,
    topCards,
    eligibleChoices,
    ...(opts?.dontReveal && { dontReveal: true }),
    ...(opts?.maxChoices !== undefined && { maxChoices: opts.maxChoices }),
    ...(opts?.maxCombinedCost !== undefined && { maxCombinedCost: opts.maxCombinedCost }),
    ...(opts?.costModifier !== undefined && { costModifier: opts.costModifier }),
    ...(opts?.freePlayFromDiscard && { freePlayFromDiscard: true }),
    action,
    continuation: opts?.continuation ?? null,
  } satisfies DeckSearchPending;
}

// Aspect penalty lives in card-playability.ts (`aspectPenalty`) — the single definition shared by
// the playability check and the payment path.