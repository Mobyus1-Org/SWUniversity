import { NameBlanked } from "@/server/engine/named-cards";
import { RevealFromHand } from "@/server/engine/core-functions";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
import { UPGRADE_DEFEATED_THIS_PHASE } from "@/server/engine/core-functions";
import type { GameState } from "@/lib/engine/game";
import { ATTACKED_BASE_LAST_ACTION } from "@/server/engine/core-functions";
import { BASE_HEALED_THIS_PHASE, UnitsThatAttackedBase } from "@/server/engine/core-functions";
import { buildLookThreeDiscard } from "@/server/engine/actions/deck-look";
import { CardKeywords } from "@/server/engine/card-db/keyword-dictionaries.ts/all-keywords";
import { ResourceTopCardOfDeck, GrantKeywordForPhase, UpgradesYouControl, InitiativePlayer } from "@/server/engine/core-functions";
import { UpgradeEligibleTargets } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { PilotingCost } from "@/server/engine/card-db/keyword-dictionaries.ts/piloting";
import { PlayerId } from "@/lib/engine/core-models";
import { BaseTargetId } from "@/server/engine/card-db/keyword-dictionaries.ts/fortify";
import { UpgradeImmuneToEnemyAbilities, CheapUpgradeBounceOffer, ReadyUnit, BaylanTargets, EliteSquadOffer, NuteGunrayOffer, buildIndirectDamage, CreateForceToken, PlayerHasUnitsInHand, buildCaptainRexSentinel, AllCaptives, AllGroundUnits, AllSpaceUnits, AllUnits, GetOtherPlayer, CanDisclose, DealDamageToBase, GetGame, GetUnitByPlayId, GetUnitsForPlayer, GetPlayer, TraitContains, CardIsLeader, IsLeaderUnit, chooseAndDefeatUnit, mandatoryTarget, mandatoryUnitTarget, optionalTarget, searchDeck, buildVaneeAbility, buildNihilusAbility, buildTakeControlOfUpgrade, buildMoveUpgradeSameController, PlayerHasUnitWithTraitInPlay, PlayerHasUnitWithAspectInPlay, HasTheForce, HealBaseForPlayer, GetHand, UseTheForce, DefeatableUpgradePlayIds, UnitHasWhenDefeatedAbility, PlayerHasAspectInDiscard, FindUpgradeByPlayId, ReadyUnitByPlayId, LAWBRINGER_ASPECTS, UnitImmuneToEnemyDefeat, UnitImmuneToEnemyBounce, UnitImmuneToEnemyCapture, DealDamageToUnit, CanUnitAttack, optionalPayResource, buildMultiAttack, ArenasWhereYouControlTheMostUnits, GiveStatModForPhase, UnitWasDefeatedThisPhase, EnemyNonLeadersThatAttackedBase, UnitRemainingHp, buildPurrgilUltraOffer, buildPhasmaOnMyCommandOffer, buildInvisibleHandOffer, UnitArenaOf, IsVehicleUnitCard, DiscardFromTopOfDeck, buildAnnihilatorOffer, UnitTraits, CanUnitReady, buildThrawnExperience, buildBadFeelingShield, BossNassOffer, DefeatableNonLeaderUnitsAtOrBelowHp, CovetousRivalsOffer, XanaduBloodOffer, PlayerControlsCardWithTitle, EnfysNest198Offer, ProfundityChoice, SavageOpressChoice, GetResources, FriendlyNonLeaderSharesTraitWithLeader, BossLyonieOffer, BogaDiscardPick, BaseUpgradeHolder, DistinctAspectsAmongUnits } from "@/server/engine/core-functions";
import { onlyHopeCost, aspectPenalty, palpatinesReturnCost, spendableFor, playCost, CardIsPlayable, DiscardUnitsPlayableAtDiscount, DefeatedThisPhaseDiscardUnitsAtDiscount } from "@/server/engine/card-playability";
import { WhenPlayedLostWithWhenDefeated, buildActOfAggressionBuff, DrawCardForPlayer, DrawCardsForPlayer, DefeatableNonLeadersWithPowerAtMost, ReadyableUnitsWithPowerAtMost, UpgradesOnEnemyUnits } from "@/server/engine/core-functions";
import { chooseFriendlyForPowerDamage } from "@/server/engine/actions/deal-power-damage";
import { IsTokenUpgrade, PilotlessVehiclePlayIds, UpgradeDestinationsOnControlChange, PilotlessFighterOrTransportPlayIds, PilotlessEnemyVehiclePlayIds, IsPilotUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { PendingResolution, ChooseOnePending, AbilityOptionPending, AbilityTargetPending, ReturnFromDiscardPending, SpreadDamagePending, SpreadTokensPending, SpreadHealPending, GiveXpMultiplePending, ChooseIndirectTargetPending, PeekHandPending, RevealFromHandPending, DiscardFromHandPending, RevealDiscardPending, ChooseAspectEffectPending, BudgetSelectPending, PlayFromHandPending, ViewCardsPending } from "@/server/engine/pending-resolution";
import { Unit } from "@/server/engine/unit";
import { CreateBattleDroid, CreateBeast, CreateCloneTrooper, CreateXWing, CreateTieFighter, CreateSpy, CreateCreditToken, CreateMandalorianToken, GiveAdvantageTokens, GiveWeaknessToken } from "@/server/engine/token-helpers";
import { AllCardTitles, CardTitle, CardType, CardCost, CardAspects, CardIsUnique, CardArena, CardTraits, GetAllCardIds } from "@/server/engine/card-db/generated";

/**
 * SHD_091 Jabba's Rancor — "Deal 3 damage to another friendly ground unit and 3 damage to an
 * enemy ground unit." Shared by its When Played and its On Attack (identical text). Both halves
 * are mandatory, so the whole ability fizzles unless BOTH a legal friendly and enemy target exist.
 * `selfPlayId` is the Rancor, excluded from the friendly list by "another".
 */
export function jabbasRancorDamage(
  player: PlayerId,
  selfPlayId: string | undefined,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const gs091 = GetGame()?.currentGameState;
  const isGround091 = (u: { playId: string; cardId: string }) =>
    (gs091 ? UnitArenaOf(gs091, u.playId) : null) === "Ground";
  const friendly091 = GetUnitsForPlayer(player)
    .filter(u => u.playId !== selfPlayId && isGround091(u));
  const enemy091 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(isGround091);
  if (friendly091.length === 0 || enemy091.length === 0) return continuation;
  return {
    type: "ability-target",
    cardId: "SHD_091",
    player,
    fromPlayIds: friendly091.map(u => u.playId),
    continuation: {
      type: "ability-target",
      cardId: "SHD_091",
      player,
      fromPlayIds: enemy091.map(u => u.playId),
      continuation,
    } satisfies AbilityTargetPending,
  } satisfies AbilityTargetPending;
}

/**
 * IC27_159 Princess Leia — "Exhaust up to 2 units in the same arena with combined cost 4 or less."
 * Unqualified "units", so either side; cost is printed cost. The same-arena rule and both budgets
 * are enforced when the choice is made (budget-select), the same shape as Jyn Erso's.
 */
export function leiaCalculatedDistractionPick(
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const eligible = AllUnits().filter(u => (CardCost(u.cardId) ?? 0) <= 4);
  if (eligible.length === 0) return continuation;
  return {
    type: "budget-select",
    cardId: "IC27_159",
    player,
    eligiblePlayIds: eligible.map(u => u.playId),
    maxCount: 2,
    maxTotalCost: 4,
    sameArena: true,
    continuation,
  } satisfies BudgetSelectPending;
}

/**
 * SHD_142 Pre Vizsla — "When Played/On Attack: You may pay the cost of an upgrade attached to
 * another non-Vehicle unit. If you do, take control of that upgrade and attach it to this unit, if
 * able. If it can't attach to this unit, defeat it instead." Shared by both triggers. Only upgrades
 * the player can afford are offered; a token has no cost, so it's free.
 */
export function buildPreVizslaOffer(
  player: PlayerId,
  prePlayId: string | undefined,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game || !prePlayId) return continuation;
  const budget = spendableFor(game.currentGameState, player);
  const pool142 = AllUnits()
    .filter(u => u.playId !== prePlayId && !TraitContains(u.cardId, "Vehicle", u.controller, u.playId))
    .flatMap(u => u.upgrades)
    .filter(upg => !CardIsLeader(upg.cardId) && (CardCost(upg.cardId) ?? 0) <= budget)
    .map(upg => upg.playId);
  if (pool142.length === 0) return continuation;
  return optionalTarget("SHD_142", player, pool142,
    "Pay the cost of an upgrade on another non-Vehicle unit to take control of it?",
    { yesLabel: "Pay", sourcePlayId: prePlayId, continuation });
}

/**
 * SHD_109 Endless Legions — "Reveal any number of resources you control. Play each unit revealed
 * this way for free (one at a time)." Offered one resource at a time until the player is done.
 * `revealable` is fixed when the event resolves — a resource that arrives mid-loop (from a played
 * unit's own ability) was never revealed, so it isn't offered.
 */
export function buildEndlessLegionsOffer(
  player: PlayerId,
  revealable: string[],
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const resources = GetPlayer(game.currentGameState, player).resources;
  const live109 = revealable.filter(id => resources.some(r => r.playId === id));
  if (live109.length === 0) return continuation;
  return optionalTarget("SHD_109", player, live109,
    "Reveal a unit resource and play it for free?",
    { yesLabel: "Reveal & play", noLabel: "Done", continuation });
}

/**
 * One of LOF_070 Anakin's two "you may give a unit -3/-3 for this phase" abilities.
 * `continuation` chains the other one after it when both are live.
 */
export function anakinMortisAbility(
  which: "heroism" | "villainy",
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const units = AllUnits();
  if (units.length === 0) return continuation;
  const aspect = which === "heroism" ? "Heroism" : "Villainy";
  return optionalTarget(`LOF_070_${which}`, player, units.map(u => u.playId),
    `${aspect} card in your discard: give a unit -3/-3 for this phase?`,
    { continuation });
}

/**
 * Non-leader units `player` may legally return to hand: either side's, minus enemy units whose
 * abilities say they can't be returned by enemy card abilities (JTL_103 Chewbacca, incl. as pilot).
 */
function bounceableUnits(player: PlayerId): Unit[] {
  return AllUnits().filter(u =>
    !Unit.FromInterface(u).IsLeader()
    && !(UnitImmuneToEnemyBounce(u) && u.controller !== player),
  );
}

/** Returns playIds for all units on both sides plus both base identifiers. */
/**
 * HMW_051 Third Sister — one step of "you may deal N damage to a unit", asked of `actor`.
 *
 * The chain is 2 → 3 → 4 and stops after the 4. Each step's actor is whoever controls the unit the
 * PREVIOUS step hit, which is why the amount rides on the pending (as `amount`) and the next step
 * is built only once a target is known. Null when there is nothing to shoot at, which ends it.
 */
export function buildThirdSisterStep(actor: PlayerId, amount: number): PendingResolution | null {
  const units = AllUnits();
  if (units.length === 0) return null;
  const pend = optionalTarget(`HMW_051_${amount}`, actor, units.map(u => u.playId),
    `Deal ${amount} damage to a unit?`, { yesLabel: `Deal ${amount}` });
  return pend;
}

/**
 * HMW_105 Nute Gunray — the next prompt in the "each friendly unit deals 1 damage to a different
 * enemy unit" chain. Friendly units that have left play are skipped; the chain ends (returning the
 * continuation) when no friendly unit is left to act or no enemy unit not already hit remains.
 */
export function buildNuteGunrayStep(
  player: PlayerId,
  queue: string[],
  hit: string[],
  continuation: PendingResolution | null,
): PendingResolution | null {
  const alive = new Set(AllUnits().map(u => u.playId));
  const rest = queue.filter(id => alive.has(id));
  const enemies = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !hit.includes(u.playId));
  if (rest.length === 0 || enemies.length === 0) return continuation;
  const [actor, ...after] = rest;
  return {
    type: "ability-target",
    cardId: "HMW_105",
    player,
    sourcePlayId: actor,
    helperText: `Choose a different enemy unit for ${CardTitle(GetUnitByPlayId(GetGame()!.currentGameState, actor)!.cardId)} to deal 1 damage to`,
    fromPlayIds: enemies.map(u => u.playId),
    damageChain: { queue: after, hit },
    unitsInPlay: true,
    continuation,
  } satisfies AbilityTargetPending;
}

function allUnitsAndBasesPlayIds(): string[] {
  return [
    ...GetUnitsForPlayer(1).map(u => u.playId),
    ...GetUnitsForPlayer(2).map(u => u.playId),
    "player1.base",
    "player2.base",
  ];
}

// ---------------------------------------------------------------------------
// LOF_079 Shatterpoint — "Choose one:
//   Defeat a non-leader unit with 3 or less remaining HP.
//   Use the Force (lose your Force token). If you do, defeat a non-leader unit."
// The two modes are built here because both the initial "Choose one" prompt and the
// single-live-mode shortcut need them.
// ---------------------------------------------------------------------------

/** Non-leader units the mode-A clause can reach (3 or less REMAINING HP). */
export function shatterpointLowHpTargets(): Unit[] {
  return AllUnits().filter(u => {
    const unit = Unit.FromInterface(u);
    return !unit.IsLeader() && unit.CurrentHP() <= 3;
  });
}

/** Every non-leader unit — what mode B can reach once the Force is spent. */
export function shatterpointAnyTargets(): Unit[] {
  return AllUnits().filter(u => !Unit.FromInterface(u).IsLeader());
}

/** Mode A: defeat a non-leader unit with 3 or less remaining HP. No cost. */
export function shatterpointModeA(cardId: string, player: PlayerId): PendingResolution | null {
  const targets = shatterpointLowHpTargets();
  if (targets.length === 0) return null;
  return mandatoryTarget(cardId, player, targets.map(u => u.playId));
}

/**
 * Mode B: Use the Force, then defeat any non-leader unit. The Force is spent up front —
 * "If you do" gates the defeat on the token actually being there.
 */
export function shatterpointModeB(
  cardId: string,
  player: PlayerId,
  gameLog: string[],
): PendingResolution | null {
  const targets = shatterpointAnyTargets();
  if (targets.length === 0) return null;
  if (!UseTheForce(player, gameLog, cardId)) return null; // no Force token → no defeat
  return mandatoryTarget(cardId, player, targets.map(u => u.playId));
}

/**
 * The "pay N resources → that many Experience tokens" prompt, shared by every card worded
 * "pay <N> resources. For each resource paid this way, give an Experience token to …"
 * (LOF_255 Curious Flock, SEC_040 Emergency Powers).
 *
 * The offered range is the card's own cap bounded by what the player can actually pay.
 * spendableFor counts Credits, and rightly so: a Credit may be defeated while paying
 * resources to pay 1 LESS (CR 375), so it raises the amount a player can declare. It does
 * NOT buy an Experience token, because a resource that went unpaid was never "paid this
 * way" — the tokens are granted per resource actually exhausted when the choice resolves.
 *
 * `maxAllowed` is the printed cap ("up to 6"); pass Infinity for "any number".
 */
export function buildPayForExperiencePrompt(
  cardId: string,
  player: PlayerId,
  targetPlayId: string,
  maxAllowed: number,
): ChooseOnePending | null {
  const game = GetGame();
  if (!game) throw new Error("Game not found in buildPayForExperiencePrompt");
  const cap = Math.min(maxAllowed, spendableFor(game.currentGameState, player));
  // Nothing payable — the only legal amount is 0, so skip the prompt entirely.
  if (cap <= 0) return null;
  return {
    type: "choose-one",
    cardId,
    player,
    // The generic choose-one prompt renders labels, so spell the amounts out — a bare
    // "0 1 2 3" gives the player no clue what the number means.
    options: Array.from({ length: cap + 1 }, (_, n) => ({
      id: String(n),
      label: n === 0 ? "Pay nothing" : `Pay ${n}`,
    })),
    data: { targetPlayId },
    continuation: null,
  } satisfies ChooseOnePending;
}

/**
 * SEC_232 Kreia's Whispers — one hand pick, destined for a fixed end of the deck.
 *
 * Rebuilt between the two steps rather than pre-chained: the options are hand INDICES and the
 * first pick removes a card, so a pre-built second prompt would point at the wrong card. Returns
 * null when the hand is empty, which is how a short deck (fewer than 3 drawn) resolves out.
 */
export function buildKreiaHandPick(player: PlayerId, destination: "top" | "bottom"): ChooseOnePending | null {
  const hand = GetHand(player);
  if (hand.length === 0) return null;
  return {
    type: "choose-one",
    cardId: "SEC_232",
    player,
    options: hand.map((c, i) => ({
      id: String(i),
      label: `${CardTitle(c.cardId) ?? c.cardId} → ${destination} of deck`,
    })),
    data: { destination },
    continuation: null,
  } satisfies ChooseOnePending;
}

/**
 * TS26_49 Separatist Council — "Choose one: Create a Battle Droid token. / Give 2 Experience tokens to a
 * Battle Droid token." Shared by its When Played and On Attack. Always a prompt (even with one mode),
 * because resolveWhenPlayed runs twice for a unit and must not create the token itself.
 */
export function buildSeparatistCouncil(player: PlayerId, continuation: PendingResolution | null): ChooseOnePending {
  const options = [{ id: "droid", label: "Create a Battle Droid token" }];
  if (AllUnits().some(u => u.cardId === "TWI_T01")) options.push({ id: "xp", label: "2 Experience tokens on a Battle Droid" });
  return { type: "choose-one", cardId: "TS26_49", player, options, continuation };
}

/**
 * A hand pick whose chosen card goes on the top or bottom of the deck: TWI_257 Private Manufacturing
 * (2 cards to the bottom, in any order) and TS26_39 Captain Vaughn (1 card on top). `remaining`
 * counts the picks still owed. Rebuilt between picks because the options are hand INDICES, so a
 * pre-built second prompt would point at the wrong card. Null on an empty hand.
 */
export function buildHandToDeckPick(cardId: string, player: PlayerId, destination: "top" | "bottom", remaining: number): ChooseOnePending | null {
  const hand = GetHand(player);
  if (hand.length === 0) return null;
  return {
    type: "choose-one",
    cardId,
    player,
    options: hand.map((c, i) => ({ id: String(i), label: `${CardTitle(c.cardId) ?? c.cardId} → ${destination} of deck` })),
    data: { destination, remaining },
    continuation: null,
  } satisfies ChooseOnePending;
}

/**
 * When Played abilities for unit cards.
 * Return a PendingResolution if further input is needed, or null to auto-resolve.
 *//**
 * When Played abilities for unit cards.
 * Return a PendingResolution if further input is needed, or null to auto-resolve.
 */
/**
 * HMW_035 Hunter — one of his two "choose two" prompts. Both modes are offered every time, because
 * the card allows the same option twice; `remaining` counts the prompts still owed.
 */
export function buildHunterChoice(
  player: PlayerId,
  remaining: number,
  continuation: PendingResolution | null,
): ChooseOnePending {
  return {
    type: "choose-one",
    cardId: "HMW_035",
    player,
    options: [
      { id: "shield", label: "Give a Shield token to a unit" },
      { id: "attack", label: "Attack with a unit (can't attack bases)" },
    ],
    data: { remaining },
    continuation,
  } satisfies ChooseOnePending;
}

/**
 * IC27_046 Vigilant Defense — "Heal 3 damage from a friendly unit or base." The buff step before it
 * changes no damage, so the list can be taken up front; the unit that step buffs is a legal pick.
 * Only damaged targets are offered; with none the step is skipped.
 */
export function buildVigilantDefenseHeal(
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const damagedUnits = GetUnitsForPlayer(player).filter(u => u.damage > 0).map(u => u.playId);
  const baseDamaged = GetPlayer(game.currentGameState, player).base.damage > 0;
  if (damagedUnits.length === 0 && !baseDamaged) return continuation;
  return {
    type: "ability-target",
    cardId: "IC27_046_heal",
    player,
    fromPlayIds: baseDamaged ? [...damagedUnits, `player${player}.base`] : damagedUnits,
    ...(baseDamaged && { fromZones: ["Base" as const] }),
    continuation,
  } satisfies AbilityTargetPending;
}

/**
 * IC27_042 Obi-Wan Kenobi — units that entered play this phase (either player's, tokens and
 * leaders included) and are still in play: the targets of his –5/–5 mode.
 */
export function UnitsThatEnteredPlayThisPhase(): Unit[] {
  const game = GetGame();
  if (!game) return [];
  const entered = new Set(game.currentGameState.roundState.cardsEnteredPlayThisPhase.map(e => e.playId));
  return AllUnits().filter(u => entered.has(u.playId));
}

/**
 * IC27_042 Obi-Wan Kenobi — "When Played: You may choose one: Play a unit that was defeated this
 * phase from your discard pile. It costs 5 resources less. / Choose a unit that entered play this
 * phase. It gets –5/–5 for this phase." Only the modes that can do something are listed, alongside
 * a decline; with neither possible there is nothing to ask.
 */
export function buildObiWanChoice(player: PlayerId): ChooseOnePending | null {
  const game = GetGame();
  if (!game) return null;
  const options: { id: string; label: string }[] = [];
  if (DefeatedThisPhaseDiscardUnitsAtDiscount(game.currentGameState, player, 5).length > 0) {
    options.push({ id: "replay", label: "Play a unit defeated this phase from your discard (5 less)" });
  }
  if (UnitsThatEnteredPlayThisPhase().length > 0) {
    options.push({ id: "shrink", label: "Give a unit that entered play this phase –5/–5" });
  }
  if (options.length === 0) return null;
  options.push({ id: "none", label: "Choose nothing" });
  return { type: "choose-one", cardId: "IC27_042", player, options, continuation: null };
}

/**
 * HMW_058 Mysterious Disappearance — the players who can be "a player" for it: those controlling a
 * non-leader unit (a piloting leader makes its host a leader unit, so IsLeaderUnit covers both).
 */
export function MysteriousDisappearancePlayers(caster: PlayerId): PlayerId[] {
  return ([caster, GetOtherPlayer(caster)] as PlayerId[])
    .filter(p => GetUnitsForPlayer(p).some(u => !IsLeaderUnit(u)));
}

/**
 * HMW_058 Mysterious Disappearance — `chooser` picks one of their own non-leader units. The
 * caster's "You may defeat that unit" offer rides as the continuation: it is what carries the
 * caster through the chooser's step, and the pick fills in which unit it is about.
 */
export function buildMysteriousDisappearancePick(
  caster: PlayerId,
  chooser: PlayerId,
  continuation: PendingResolution | null,
): AbilityTargetPending | null {
  const units = GetUnitsForPlayer(chooser).filter(u => !IsLeaderUnit(u));
  if (units.length === 0) return null;
  return {
    type: "ability-target",
    cardId: "HMW_058_pick",
    player: chooser, // the CHOSEN player answers, not the caster
    helperText: `${CardTitle("HMW_058")}: choose a non-leader unit you control.`,
    fromPlayIds: units.map(u => u.playId),
    continuation: {
      type: "ability-option",
      cardId: "HMW_058_defeat",
      player: caster,
      helperText: `${CardTitle("HMW_058")}: defeat that unit?`,
      yesLabel: "Defeat it",
      noLabel: "Skip",
      onYes: null,
      continuation,
    } satisfies AbilityOptionPending,
  } satisfies AbilityTargetPending;
}

/**
 * HMW_244 Separatist Harbinger — "When Played/On Attack: An opponent chooses a unit or base they
 * control. You may deal 2 damage to it." The OPPONENT picks (a unit or their base); the caster's
 * "you may" rides as the continuation and the pick fills in which target it is about, the same
 * two-step shape as HMW_058 Mysterious Disappearance.
 */
export function buildHarbingerPick(
  caster: PlayerId,
  continuation: PendingResolution | null,
): AbilityTargetPending {
  const foe = GetOtherPlayer(caster);
  return {
    type: "ability-target",
    cardId: "HMW_244_pick",
    player: foe,
    helperText: `${CardTitle("HMW_244")}: choose a unit or base you control.`,
    fromPlayIds: [...GetUnitsForPlayer(foe).map(u => u.playId), BaseTargetId(foe)],
    continuation: {
      type: "ability-option",
      cardId: "HMW_244_deal",
      player: caster,
      helperText: `${CardTitle("HMW_244")}: deal 2 damage to it?`,
      yesLabel: "Deal 2",
      noLabel: "Skip",
      onYes: null,
      continuation,
    } satisfies AbilityOptionPending,
  } satisfies AbilityTargetPending;
}

/**
 * "Attack with a [<trait>] unit. It gets +N/+0 for this attack." events: the trait the attacker
 * must have (none = any unit) and N. The When Played offer and the dispatch handler both read it.
 */
export const ATTACK_WITH_POWER_BUFF_EVENTS: Record<string, { trait?: string; power: number }> = {
  IBH_021: { power: 2 },                    // Improvised Detonation
  IBH_030: { power: 2 },                    // Improvised Detonation (alt printing)
  LOF_224: { trait: "Creature", power: 4 }, // Pounce
  HMW_239: { trait: "Creature", power: 4 }, // Pounce (HMW reprint)
};

let costNumberOptions: { id: string; label: string }[] | null = null;

/**
 * The numbers a "Choose a number" ability offers: 0 up to the highest printed cost, so every card
 * a deck can hold is nameable.
 */
export function CostNumberOptions(): { id: string; label: string }[] {
  if (!costNumberOptions) {
    const max = Math.max(...GetAllCardIds().map(id => CardCost(id) ?? 0));
    costNumberOptions = Array.from({ length: max + 1 }, (_, n) => ({ id: String(n), label: String(n) }));
  }
  return costNumberOptions;
}

/**
 * C-3PO (SOR_238) — "When Played/On Attack: Choose a number, then look at the top card of your
 * deck. If its cost is the chosen number, you may reveal and draw it." The number is picked first;
 * resolveChooseOne then looks at the top card. An empty deck has nothing to look at: no prompt.
 */
export function buildC3poNumberChoice(
  cardId: string,
  player: PlayerId,
  continuation: PendingResolution | null,
): ChooseOnePending | null {
  const game = GetGame();
  if (!game || GetPlayer(game.currentGameState, player).deck.length === 0) return null;
  return { type: "choose-one", cardId, player, options: CostNumberOptions(), continuation };
}

/**
 * "When Played: You may return a <kind of> card from your discard pile to your hand." — the
 * yes/no offer, or null when nothing in the discard qualifies. `eligible` picks the kind.
 */
function optionalReturnFromDiscard(
  cardId: string,
  player: PlayerId,
  playId: string | undefined,
  eligible: (discardCardId: string) => boolean,
  helperText: string,
): AbilityOptionPending | null {
  const game = GetGame();
  if (!game) return null;
  const eligibleCards = GetPlayer(game.currentGameState, player).discard.filter(c => eligible(c.cardId));
  if (eligibleCards.length === 0) return null;
  return {
    type: "ability-option",
    cardId,
    player,
    sourcePlayId: playId,
    helperText,
    yesLabel: "Return",
    noLabel: "Skip",
    onYes: {
      type: "return-from-discard",
      cardId,
      player,
      maxCount: 1,
      eligiblePlayIds: eligibleCards.map(c => c.playId),
      continuation: null,
    },
    continuation: null,
  };
}

/** TWI_227 Prisoner of War — what `captor` may take: an enemy non-leader, non-Vehicle unit in its arena. */
export function prisonerVictims(captor: Unit): Unit[] {
  const gs = GetGame()!.currentGameState;
  const arena = UnitArenaOf(gs, captor.playId);
  return GetUnitsForPlayer(GetOtherPlayer(captor.controller)).filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(u)
    && UnitArenaOf(gs, u.playId) === arena && !TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
}
/** LOF_248 Jocasta Nu — "a different eligible unit": either side, unlike the same-controller upgrade moves. */
export function jocastaDestinations(upgradeCardId: string, holderPlayId: string, player: PlayerId): string[] {
  return UpgradeEligibleTargets(upgradeCardId, GetGame()!.currentGameState, player).filter(id => id !== holderPlayId);
}
/** Enemy non-leader units `captor` could capture: the same arena, not immune. */
export function captureVictims(captor: Unit): Unit[] {
  const gs = GetGame()!.currentGameState;
  const arena = UnitArenaOf(gs, captor.playId);
  return GetUnitsForPlayer(GetOtherPlayer(captor.controller)).filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(u)
    && UnitArenaOf(gs, u.playId) === arena);
}
/** SHD_232 Relentless Pursuit — only a victim costing the same as or less than its captor. */
export function pursuitVictims(captor: Unit): Unit[] {
  return captureVictims(captor).filter(u => (CardCost(u.cardId) ?? 0) <= (CardCost(captor.cardId) ?? 0));
}
export function resolveWhenPlayed(
  cardId: string,
  player: PlayerId,
  playId?: string,
): PendingResolution | null {
  const game = GetGame();
  if (!game) throw new Error("Game not found in resolveWhenPlayedAbility");
  if (WhenPlayedLostWithWhenDefeated(cardId)) return null; // IC27_172 Razor Crest
  if (NameBlanked(game.currentGameState, cardId, player)) return null; // SEC_046
  switch (cardId) {
    case "ASH_219": // Jod Na Nawood — "You may pay 4 resources. If you do, choose an arena. Exhaust each unit in that arena."
      return spendableFor(game.currentGameState, player) < 4 ? null : {
        type: "ability-option", cardId, player, helperText: "Pay 4 resources to exhaust each unit in an arena?", yesLabel: "Pay 4", noLabel: "Skip",
        onYes: { type: "choose-one", cardId, player, options: [{ id: "ground", label: "Ground" }, { id: "space", label: "Space" }], continuation: null },
        continuation: null,
      } satisfies AbilityOptionPending;
    case "ASH_107": { // Clan Wren Loyalist — search 5 for a card that shares a Trait with a unit you control.
      const traits107 = [...new Set(GetUnitsForPlayer(player).flatMap(u => UnitTraits(u)))];
      return traits107.length === 0 ? null : searchDeck(cardId, player, 5, "draw", { filter: { anyTrait: traits107 }, maxChoices: 1 });
    }
    case "LAW_229": // The Master Codebreaker
      return searchDeck(cardId, player, 8, "draw", { filter: { trait: "Gambit" }, maxChoices: 1 });
    case "LOF_103": // Following the Path — up to 2 Force units, on top in any order; the rest go to the bottom.
      return searchDeck(cardId, player, 8, "scry", { filter: { type: "Unit", trait: "Force" }, maxChoices: 2 });
    case "LOF_115": // Dagoyan Master
      return HasTheForce(player) ? { type: "ability-option", cardId, player, helperText: "Use the Force to search for a Force unit?",
        yesLabel: "Use the Force", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending : null;
    case "LAW_237": // Qui-Gon Jinn
      return buildLookThreeDiscard(game.currentGameState, player, null);
    case "TS26_38": // Dooku's Solar Sailer
      return solarSailerXp(player, playId, null);
    case "SEC_112": // Orn Free Taa
      return searchDeck(cardId, player, 10, "draw", { filter: { trait: "Law" }, maxChoices: 1 });
    case "SEC_212": { // Libertine — an enemy unit captures a non-leader friendly unit.
      const foes212 = GetUnitsForPlayer(GetOtherPlayer(player));
      const mine212 = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      return foes212.length === 0 || mine212.length === 0 ? null : mandatoryTarget(cardId, player, foes212.map(u => u.playId));
    }
    case "SEC_223": // Duchess's Investigators
      return CanDisclose(player, ["Cunning"]) && GetPlayer(game.currentGameState, GetOtherPlayer(player)).hand.length > 0
        ? discloseOffer(cardId, player, ["Cunning"], "Disclose Cunning to make the opponent discard a random card?") : null;
    case "SEC_230": // Charged with Espionage
      return CanDisclose(player, ["Cunning", "Cunning"])
        ? discloseOffer(cardId, player, ["Cunning", "Cunning"], "Disclose CunningCunning to look at the opponent's hand?") : null;
    case "SEC_211": // Faith in Your Friends — the disclose follows the draw (see the deck-search handler).
      return searchDeck(cardId, player, 3, "draw", { maxChoices: 1, dontReveal: true }) ?? faithInYourFriendsOffer(player);
    case "TS26_27": { // Fortune and Glory — this unit captures a non-leader unit.
      const prey27 = AllUnits().filter(u => u.playId !== playId && !IsLeaderUnit(u));
      return prey27.length === 0 ? null : { ...mandatoryTarget(cardId, player, prey27.map(u => u.playId)), sourcePlayId: playId };
    }
    case "TS26_46": { // Secret Marriage — a Shield token to each of up to 2 non-Vehicle units.
      const units46 = AllUnits().filter(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      return units46.length === 0 ? null : { ...mandatoryTarget(cardId, player, units46.map(u => u.playId)), needsMultiple: true, maxTargets: 2 };
    }
    case "TS26_61": { // Encircle — a friendly unit captures an enemy non-leader unit in the same arena.
      const captors61 = GetUnitsForPlayer(player).filter(u => prisonerCaptorHasVictim(u));
      return captors61.length === 0 ? null : mandatoryTarget(cardId, player, captors61.map(u => u.playId));
    }
    case "HMW_078": { // Qui-Gon Jinn — may defeat a unit that attacked your base this phase.
      const attackers78 = [...new Set(UnitsThatAttackedBase(player).map(a => a.playId))]
        .filter(id => id !== playId && GetUnitByPlayId(game.currentGameState, id));
      return attackers78.length === 0 ? null
        : optionalTarget(cardId, player, attackers78, "Defeat a unit that attacked your base this phase?", { yesLabel: "Defeat", sourcePlayId: playId });
    }
    case "HMW_253": { // Forced Pacification — defeat any number of friendly units.
      const mine253 = GetUnitsForPlayer(player);
      return mine253.length === 0 ? null : { ...mandatoryTarget(cardId, player, mine253.map(u => u.playId)), needsMultiple: true, maxTargets: mine253.length };
    }
    case "SHD_243": { // Altering the Deal — discard a captured card guarded by a friendly unit.
      const captives243 = GetUnitsForPlayer(player).flatMap(u => u.captives ?? []);
      return captives243.length === 0 ? null : mandatoryTarget(cardId, player, captives243.map(c => c.playId));
    }
    case "ASH_162": { // Rash Action — attack with a unit, +1/+0.
      const attackers162 = (GetUnitsForPlayer(player, true) as Unit[]).filter(u => CanUnitAttack(u));
      return attackers162.length === 0 ? null : mandatoryTarget(cardId, player, attackers162.map(u => u.playId));
    }
    case "JTL_047": // Admiral Yularen — "Choose Grit, Restore 1, Sentinel, or Shielded."
      return { type: "choose-one", cardId, player, data: { playId: playId ?? "" }, continuation: null,
        options: [{ id: "Grit", label: "Grit" }, { id: "Restore_1", label: "Restore 1" }, { id: "Sentinel", label: "Sentinel" }, { id: "Shielded", label: "Shielded" }] };
    case "LOF_262": // Go Into Hiding
    case "SEC_231": { // Implicate
      const any = AllUnits();
      return any.length === 0 ? null : mandatoryTarget(cardId, player, any.map(u => u.playId));
    }
    case "TWI_072": { // I Have the High Ground
      const mine072 = GetUnitsForPlayer(player);
      return mine072.length === 0 ? null : mandatoryTarget(cardId, player, mine072.map(u => u.playId));
    }
    case "JTL_178": { // Face Off — "If no player has taken the initiative this phase, you may ready an enemy unit."
      const foes178 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !u.ready);
      return game.currentGameState.initiativeClaimed || foes178.length === 0 ? null
        : optionalTarget(cardId, player, foes178.map(u => u.playId), "Ready an enemy unit?", { yesLabel: "Ready" });
    }
    case "SHD_145": // Headhunting — up to 3 attacks, no bases, Bounty Hunters +2/+0.
      return buildMultiAttack(cardId, player, 3);
    case "LOF_219": { // Psychometry — choose another card in your discard pile.
      const pile = GetPlayer(game.currentGameState, player).discard;
      const self = pile.findIndex(c => c.cardId === cardId);
      const options = pile.filter((_, i) => i !== self).filter(c => CardTraits(c.cardId).length > 0)
        .map(c => ({ id: c.playId, label: CardTitle(c.cardId) }));
      return options.length === 0 ? null : { type: "choose-one", cardId, player, options, continuation: null };
    }
    case "SEC_192": { // Grand Moff Tarkin — take an enemy non-leader Vehicle until he leaves play.
      const rides = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u) && TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      return rides.length === 0 ? null : { ...mandatoryTarget(cardId, player, rides.map(u => u.playId)), sourcePlayId: playId };
    }
    case "TWI_211": { // Sly Moore — take an enemy token unit and ready it until regroup.
      const tokens = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => Unit.FromInterface(u).IsTokenUnit());
      return tokens.length === 0 ? null : mandatoryTarget(cardId, player, tokens.map(u => u.playId));
    }
    case "LOF_189": { // Liberated by Darkness — "Use the Force. If you do, take control of a non-leader unit."
      if (!UseTheForce(player, game.gameLog, cardId)) return null;
      const prey = AllUnits().filter(u => !IsLeaderUnit(u));
      return prey.length === 0 ? null : mandatoryTarget(cardId, player, prey.map(u => u.playId));
    }
    case "TWI_201": { // Aid from the Innocent — 2 Heroism non-unit cards, playable this phase for 2 less.
      const search = searchDeck(cardId, player, 10, "discard", { filter: { aspect: "Heroism", notType: "Unit" }, maxChoices: 2 });
      return search && { ...search, discardPlayDiscount: 2 };
    }
    case "TWI_040": { // A Fine Addition
      const gs = game.currentGameState;
      if (!gs.roundState.cardsLeftPlayThisPhase.some(e => e.fromPlayer !== player && (e.reason === "defeated" || e.reason === "token-defeated"))) return null;
      const options = [
        ...GetPlayer(gs, player).hand.map((c, i) => ({ zone: "h", key: String(i), cardId: c.cardId, from: "your hand" })),
        ...GetPlayer(gs, player).discard.map(c => ({ zone: "d", key: c.playId, cardId: c.cardId, from: "your discard" })),
        ...GetPlayer(gs, GetOtherPlayer(player)).discard.map(c => ({ zone: "d", key: c.playId, cardId: c.cardId, from: "their discard" })),
      ].filter(o => CardType(o.cardId) === "Upgrade" && CardIsPlayable(gs, player, o.cardId, aspectPenalty(gs, player, o.cardId)))
        .map(o => ({ id: `${o.zone}:${o.key}`, label: `${CardTitle(o.cardId)} (${o.from})` }));
      return options.length === 0 ? null : { type: "choose-one", cardId, player, options, continuation: null };
    }
    case "LAW_245": { // Salvaged Materials — an Item upgrade from your discard pile, 3 less.
      const gs = game.currentGameState;
      const options = GetPlayer(gs, player).discard
        .filter(c => CardType(c.cardId) === "Upgrade" && TraitContains(c.cardId, "Item", player) && CardIsPlayable(gs, player, c.cardId, 3))
        .map(c => ({ id: c.playId, label: CardTitle(c.cardId) }));
      return options.length === 0 ? null : { type: "choose-one", cardId, player, options, continuation: null };
    }
    case "LOF_188": { // As I Have Foreseen
      const gs = game.currentGameState;
      const top = GetPlayer(gs, player).deck.at(-1)?.cardId;
      if (!top || !HasTheForce(player) || !CardIsPlayable(gs, player, top, 4)) return null;
      return { type: "ability-option", cardId: "LOF_188_play", player, helperText: `The top card is ${CardTitle(top)}. Use the Force to play it for 4 less?`,
        yesLabel: "Play", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    }
    case "ASH_042": { // Jabba the Hutt — may return an upgrade to its owner's hand.
      const ups = AllUnits().flatMap(u => u.upgrades).map(u => u.playId!);
      return ups.length === 0 ? null : optionalTarget(cardId, player, ups, "Return an upgrade to its owner's hand?", { yesLabel: "Return" });
    }
    case "ASH_090": { // Reforge — defeat an upgrade on a friendly unit.
      const ups = GetUnitsForPlayer(player).flatMap(u => u.upgrades).map(u => u.playId!);
      return ups.length === 0 ? null : mandatoryTarget(cardId, player, ups);
    }
    case "SHD_228": // Bounty Posting
      return searchDeck(cardId, player, -1, "draw", { filter: { type: "Upgrade", trait: "Bounty" }, maxChoices: 1 });
    case "SEC_194": { // Fully Armed and Operational
      const gs = game.currentGameState;
      if (!gs.currentEffects.some(e => e.cardId === ATTACKED_BASE_LAST_ACTION && e.affectedPlayer === GetOtherPlayer(player))) return null;
      const units = GetPlayer(gs, player).hand.map((c, i) => [c.cardId, i] as const)
        .filter(([id]) => CardType(id) === "Unit" && CardIsPlayable(gs, player, id, 0)).map(([, i]) => i);
      return units.length === 0 ? null : { type: "play-from-hand", cardId, player, eligibleHandIndices: units };
    }
    case "SEC_131": { // Let's Talk — each friendly unit captures an enemy non-leader unit in its arena.
      return buildCaptureRound(game.currentGameState, player, GetUnitsForPlayer(player).map(u => u.playId), null);
    }
    case "SEC_242": { // Elia Kane — look at 3 enemy resources; may defeat 1.
      const theirs = [...GetPlayer(game.currentGameState, GetOtherPlayer(player)).resources].sort(() => Math.random() - 0.5).slice(0, 3);
      return theirs.length === 0 ? null : { type: "choose-one", cardId, player, continuation: null,
        options: [...theirs.map(r => ({ id: r.playId, label: `Defeat ${CardTitle(r.cardId)}` })), { id: "none", label: "Defeat nothing" }] };
    }
    case "ASH_039": // Baylan Skoll — shared with his When Attack Ends.
      return baylanRewards(game.currentGameState, player, null);
    case "SEC_037": { // Cantwell Arrestor Cruiser
      const needs = ["Vigilance", "Vigilance", "Villainy"];
      return GetUnitsForPlayer(GetOtherPlayer(player)).length > 0 && CanDisclose(player, needs)
        ? { type: "ability-option", cardId, player, helperText: "Disclose VigilanceVigilanceVillainy?", yesLabel: "Disclose", noLabel: "Skip",
          onYes: { type: "play-from-hand", cardId, player, sourcePlayId: playId, discloseNeeds: needs, continuation: null }, continuation: null } : null;
    }
    case "TS26_51": { // Lom Pyke — the opponent may heal 5; if they do, you give 2 XP.
      const foe = GetOtherPlayer(player);
      return GetPlayer(game.currentGameState, foe).base.damage === 0 ? null
        : { type: "ability-option", cardId, player: foe, helperText: "Heal 5 damage from your base? Your opponent then gives 2 Experience tokens.",
          yesLabel: "Heal 5", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    }
    case "IC27_148": { // Count Dooku — may exhaust a unit.
      const ready = AllUnits().filter(u => u.ready && u.playId !== playId);
      return ready.length === 0 ? null : optionalTarget(cardId, player, ready.map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust" });
    }
    case "SEC_126": { // Trade Route Taxation
      const gs = game.currentGameState;
      const foe = GetOtherPlayer(player);
      if (GetUnitsForPlayer(player).length > GetUnitsForPlayer(foe).length) {
        gs.currentEffects.push({ cardId: "SEC_126_no_events", duration: "Phase", affectedPlayer: foe });
      }
      return null;
    }
    case "TS26_31": { // Chaotic Diversion — "Ready an enemy unit."
      const foes = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !u.ready);
      return foes.length === 0 ? buildDiversionShield(player) : mandatoryTarget(cardId, player, foes.map(u => u.playId));
    }
    case "LOF_203": // Premonition of Doom
      game.currentGameState.currentEffects.push({ cardId: "LOF_203_armed", duration: "Phase", affectedPlayer: player });
      return null;
    case "LOF_043": { // The Tragedy of Plagueis
      const mine = GetUnitsForPlayer(player);
      return mine.length === 0 ? buildPlagueisSacrifice(player) : mandatoryTarget(cardId, player, mine.map(u => u.playId));
    }
    case "SEC_145": // Confidence in Victory
      return { type: "choose-one", cardId, player, options: [{ id: "ground", label: "Ground" }, { id: "space", label: "Space" }], continuation: null };
    case "LOF_042": { // Always Two
      const sith = GetUnitsForPlayer(player).filter(u => CardIsUnique(u.cardId) && TraitContains(u.cardId, "Sith", player, u.playId));
      return sith.length < 2 ? null : { ...mandatoryTarget(cardId, player, sith.map(u => u.playId)), needsMultiple: true, maxTargets: 2 };
    }
    case "SEC_053": { // One in a Million
      const targets = oneInAMillionTargets(game.currentGameState, cardId, player);
      return targets;
    }
    case "SEC_245": { // When Has Become Now — play a Plot card from your resources.
      const gs = game.currentGameState;
      const options = GetPlayer(gs, player).resources
        .filter(r => HasPlot(r.cardId) && r.cardId !== cardId && spendableFor(gs, player) - (r.ready ? 1 : 0) >= playCost(gs, player, r.cardId))
        .map(r => ({ id: r.playId, label: `Play ${CardTitle(r.cardId)} (${playCost(gs, player, r.cardId)})` }));
      if (options.length === 0) {
        ResourceTopCardOfDeck(gs, player, game.gameLog, cardId);
        return null;
      }
      return { type: "choose-one", cardId, player, options, continuation: null };
    }
    case "SHD_194": { // Triple Dark Raid
      const gs = game.currentGameState;
      const search = searchDeck(cardId, player, 7, "draw", { filter: { trait: "Vehicle", type: "Unit" }, maxChoices: 1 });
      if (!search) return null;
      const eligibleChoices = search.eligibleChoices.filter(c => spendableFor(gs, player) >= Math.max(0, playCost(gs, player, c.cardId) - 5));
      return eligibleChoices.length === 0 ? null : { ...search, eligibleChoices, playDiscount: 5 };
    }
    case "SHD_205": // Let the Wookiee Win — an opponent chooses one.
      return { type: "choose-one", cardId, player: GetOtherPlayer(player), data: { caster: player }, continuation: null,
        options: [{ id: "resources", label: "They ready up to 6 resources" }, { id: "unit", label: "They ready a unit (a Wookiee also attacks, +2/+0)" }] };
    case "TS26_80": { // Reveal Intentions — each discards a card from the other's hand, then each draws.
      const gs = game.currentGameState;
      const foe = GetOtherPlayer(player);
      RevealFromHand(gs, player, "TS26_80");
      RevealFromHand(gs, foe, "TS26_80");
      const second: PendingResolution | null = GetPlayer(gs, player).hand.length === 0 ? null
        : { type: "peek-hand", peekingPlayer: foe, targetPlayer: player, mustDiscard: true, thenBothDraw: player, continuation: null };
      if (GetPlayer(gs, foe).hand.length > 0) {
        return { type: "peek-hand", peekingPlayer: player, targetPlayer: foe, mustDiscard: true, continuation: second,
          ...(second ? {} : { thenBothDraw: player }) };
      }
      if (second) return second;
      DrawCardForPlayer(gs, game.gameLog, player);
      DrawCardForPlayer(gs, game.gameLog, foe);
      return null;
    }
    case "TWI_204": { // Impropriety Among Thieves
      const mine = GetUnitsForPlayer(player).filter(u => u.ready && !IsLeaderUnit(u));
      const theirs = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => u.ready && !IsLeaderUnit(u));
      return mine.length === 0 || theirs.length === 0 ? null : mandatoryTarget(cardId, player, mine.map(u => u.playId));
    }
    case "ASH_104": // Dathomiri Magicks
      return dathomiriPick(game.currentGameState, player, 3);
    case "ASH_110": // Admiral Ackbar
      return { type: "ability-option", cardId, player, sourcePlayId: playId, helperText: "Defeat Admiral Ackbar to play space units from your deck?",
        yesLabel: "Defeat", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "ASH_224": // Elzar Mann — distribute up to 5 Advantage tokens among other friendly units.
      return elzarPick(game.currentGameState, game.gameLog, player, playId ?? "", 0);
    case "SEC_073": // The Eye of Aldhani
      game.currentGameState.currentEffects.push({ cardId: "SEC_073_toll", duration: "Permanent", affectedPlayer: GetOtherPlayer(player) });
      return null;
    case "LOF_222": { // A Precarious Predicament
      const foes = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u));
      return foes.length === 0 ? null : mandatoryTarget(cardId, player, foes.map(u => u.playId));
    }
    case "ASH_077": // Ryder Azadi
      return nameACard(cardId, player, playId, "Opponents can't play that card while Ryder Azadi is in play.");
    case "SEC_046": // Galen Erso
      return nameACard(cardId, player, playId, "Your opponent's cards with that name lose all abilities while Galen Erso is in play.");
    case "LAW_243": // Transmission Jamming
      return nameACard(cardId, player, playId, "Cards with that name can't be played this phase.");
    case "SEC_260": // Inspector's Shuttle — nothing to count against an empty hand.
      return GetPlayer(game.currentGameState, GetOtherPlayer(player)).hand.length === 0 ? null
        : nameACard(cardId, player, playId, "An Experience token per copy in your opponent's hand.");
    case "SHD_202": { // Qi'ra — look at the hand first, then name.
      const foe = GetOtherPlayer(player);
      const naming = nameACard(cardId, player, playId, "That card costs your opponent 3 more while Qi'ra is in play.");
      const theirs = GetPlayer(game.currentGameState, foe).hand;
      return theirs.length === 0 ? naming
        : { type: "view-cards", cardId, player, helperText: "Your opponent's hand.", cards: theirs.map(c => c.cardId), viewedPlayer: foe, continuation: naming };
    }
    case "ASH_260": // Mos Espa Watermonger — "You may draw a card. If you do, discard a card."
      return { type: "ability-option", cardId, player, helperText: "Draw a card, then discard a card?", yesLabel: "Draw", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "HMW_217": { // Don't Touch Anything — "Deal 3 damage to a random enemy unit."
      const foes217 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (foes217.length === 0) return null;
      const victim217 = foes217[Math.floor(Math.random() * foes217.length)];
      game.gameLog.push(`${CardTitle(cardId)}: ${CardTitle(victim217.cardId)} was chosen at random.`);
      DealDamageToUnit(game.currentGameState, cardId, victim217.playId, 3, game.gameLog, player);
      return null;
    }
    case "HMW_161": { // Raze to Ruin — "Each player discards all but 3 cards from their hand." Each chooses their own.
      const excess161 = (p: PlayerId) => Math.max(0, GetPlayer(game.currentGameState, p).hand.length - 3);
      const foe161 = GetOtherPlayer(player);
      const second161: PendingResolution | null = excess161(foe161) > 0
        ? { type: "discard-from-hand", targetPlayer: foe161, count: excess161(foe161), continuation: null } : null;
      return excess161(player) > 0
        ? { type: "discard-from-hand", targetPlayer: player, count: excess161(player), continuation: second161 }
        : second161;
    }
    case "LAW_171": // Stockpile — "Resource this event and the top card of your deck." (the event itself: EVENTS_THAT_RESOURCE_THEMSELVES)
      ResourceTopCardOfDeck(game.currentGameState, player, game.gameLog, cardId);
      return null;
    case "LAW_203": { // Daring Delve — discard 2 from the deck; you may return an Aggression card discarded this way.
      const milled203 = DiscardFromTopOfDeck(game.currentGameState, player, 2, game.gameLog, cardId);
      // The cards just discarded sit at the front of the pile (newest first).
      const fresh203 = GetPlayer(game.currentGameState, player).discard.slice(0, milled203.length)
        .filter(c => CardAspects(c.cardId).includes("Aggression"));
      return fresh203.length > 0
        ? { type: "return-from-discard", cardId, player, maxCount: 1, eligiblePlayIds: fresh203.map(c => c.playId), optional: true, continuation: null }
        : null;
    }
    case "TS26_69": { // Remove the Chip — "Deal 2 damage to a unit. If it's a Clone, ready it."
      const units69 = AllUnits();
      return units69.length > 0 ? mandatoryUnitTarget(cardId, player, units69.map(u => u.playId)) : null;
    }
    case "TWI_257": { // Private Manufacturing — draw 2; with no token units, 2 cards from hand to the bottom.
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 2);
      const hasToken257 = GetUnitsForPlayer(player).some(u => Unit.FromInterface(u).IsTokenUnit());
      return hasToken257 ? null : buildHandToDeckPick(cardId, player, "bottom", 2);
    }
    case "HMW_101": { // Trust Yourself — a Shield token to a unit, then search the top 3 and draw a card.
      const units101 = AllUnits();
      return units101.length > 0
        ? mandatoryUnitTarget(cardId, player, units101.map(u => u.playId))
        : searchDeck(cardId, player, 3, "draw", { maxChoices: 1 });
    }
    case "TS26_62": // R2-D2 (Raid 2) — "You may deal 2 damage to a base. If you do, that base's controller draws a card."
      return optionalTarget(cardId, player, ["player1.base", "player2.base"], "Deal 2 damage to a base? Its controller draws a card.", { yesLabel: "Deal 2" });
    case "TS26_30": { // Maul (Sentinel) — "When Played: You may attack with another unit."
      const others30 = GetUnitsForPlayer(player, true).filter(u => u.playId !== playId && CanUnitAttack(u));
      return others30.length > 0
        ? optionalTarget(cardId, player, others30.map(u => u.playId), "Attack with another unit?", { yesLabel: "Attack" })
        : null;
    }
    case "SEC_158": // Oppression Breeds Rebellion — "If a friendly unit was defeated while attacking this phase, draw 3 cards."
      if (game.currentGameState.roundState.cardsLeftPlayThisPhase.some(e => e.fromPlayer === player && e.whileAttacking)) {
        DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 3);
      }
      return null;
    case "LOF_167": { // Saesee Tiin — "If you have the initiative, deal 1 damage to each of up to 3 units."
      if (InitiativePlayer() !== player) return null;
      const units167 = AllUnits();
      return units167.length > 0
        ? { type: "ability-target", cardId, player, fromPlayIds: units167.map(u => u.playId), needsMultiple: true, maxTargets: 3, continuation: null }
        : null;
    }
    case "HMW_154": { // Dooku's Solar Sailer — "If you control a unit that costs 1 or less, each opponent discards a card from their hand."
      const cheap154 = GetUnitsForPlayer(player).some(u => (CardCost(u.cardId) ?? 0) <= 1);
      const foe154 = GetOtherPlayer(player);
      return cheap154 && GetPlayer(game.currentGameState, foe154).hand.length > 0
        ? { type: "discard-from-hand", targetPlayer: foe154, count: 1, continuation: null }
        : null;
    }
    case "TS26_49": // Separatist Council
      return buildSeparatistCouncil(player, null);
    case "TS26_28": { // Prime Minister Almec — "Give a friendly unit +2/+2. Exhaust each enemy unit in its arena with less power."
      const mine28 = GetUnitsForPlayer(player);
      return mine28.length > 0 ? mandatoryUnitTarget(cardId, player, mine28.map(u => u.playId)) : null;
    }
    case "TS26_32": { // Reckless Landing — play a unit from hand for 4 less, then 4 damage to it.
      const playable32 = GetPlayer(game.currentGameState, player).hand
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => CardType(c.cardId) === "Unit" && CardIsPlayable(game.currentGameState, player, c.cardId, 4))
        .map(({ i }) => i);
      return playable32.length > 0
        ? { type: "play-from-hand", cardId, player, eligibleHandIndices: playable32, costReduction: 4, continuation: null }
        : null;
    }
    case "TS26_33": { // Kouhun Assassination — "An opponent may discard a card. If they do, give a non-Vehicle unit –8/–8."
      const foe33 = GetOtherPlayer(player);
      return GetPlayer(game.currentGameState, foe33).hand.length > 0
        ? { type: "ability-option", cardId, player: foe33, helperText: "Discard a card? Your opponent then gives a non-Vehicle unit –8/–8.",
            yesLabel: "Discard", noLabel: "Decline", onYes: null, continuation: null } satisfies AbilityOptionPending
        : null;
    }
    case "TS26_70": { // Backed by Black Sun — 1 damage to an enemy unit, then damage equal to the damaged enemy units.
      const foes70 = GetUnitsForPlayer(GetOtherPlayer(player));
      return foes70.length > 0 ? mandatoryUnitTarget(cardId, player, foes70.map(u => u.playId)) : null;
    }
    case "TWI_185": { // Ziro the Hutt — "For each opponent, you may exhaust a unit that player controls."
      const foes185 = GetUnitsForPlayer(GetOtherPlayer(player));
      return foes185.length > 0
        ? optionalTarget(cardId, player, foes185.map(u => u.playId), "Exhaust an enemy unit?", { yesLabel: "Exhaust" })
        : null;
    }
    case "TWI_188": { // Wartime Profiteering — look at as many cards as units defeated this phase; draw 1.
      const defeated188 = game.currentGameState.roundState.cardsLeftPlayThisPhase
        .filter(e => e.reason === "defeated" || e.reason === "token-defeated").length;
      return defeated188 > 0 ? searchDeck(cardId, player, defeated188, "draw", { maxChoices: 1, dontReveal: true }) : null;
    }
    case "LAW_179": // Fear and Dead Men — 4 damage to each enemy ground unit (the discount is in card-playability).
      for (const u of GetUnitsForPlayer(GetOtherPlayer(player)).filter(x => UnitArenaOf(game.currentGameState, x.playId) === "Ground")) {
        DealDamageToUnit(game.currentGameState, cardId, u.playId, 4, game.gameLog, player);
      }
      return null;
    case "LAW_226": { // Secret Battle of Pretend — exhaust a friendly unit; an enemy unit per different aspect it has.
      const ready226 = GetUnitsForPlayer(player, true);
      return ready226.length > 0 ? mandatoryUnitTarget(cardId, player, ready226.map(u => u.playId)) : null;
    }
    case "LAW_193": // Mid Rim Sharpshooter — "You may pay 1. If you do, an opponent discards a card."
      return GetPlayer(game.currentGameState, GetOtherPlayer(player)).hand.length > 0
        ? optionalPayResource(cardId, player, "Pay 1 resource to make an opponent discard a card?")
        : null;
    case "LOF_218": { // Impossible Escape — exhaust a friendly unit OR use the Force; then exhaust an enemy and draw.
      const options218: { id: string; label: string }[] = [];
      if (GetUnitsForPlayer(player, true).length > 0) options218.push({ id: "unit", label: "Exhaust a friendly unit" });
      if (HasTheForce(player)) options218.push({ id: "force", label: "Use the Force" });
      if (options218.length === 0) return null;
      options218.push({ id: "skip", label: "Neither" });
      return { type: "choose-one", cardId, player, options: options218, continuation: null } satisfies ChooseOnePending;
    }
    case "SEC_178": { // Pursue the Lead — a chosen player discards a card; 3 or less creates a Spy token.
      const holders178 = ([player, GetOtherPlayer(player)] as PlayerId[])
        .filter(p => GetPlayer(game.currentGameState, p).hand.length > 0);
      return holders178.length > 0
        ? { type: "choose-one", cardId, player, continuation: null,
            options: holders178.map(p => ({ id: String(p), label: p === player ? "You discard" : "Your opponent discards" })) } satisfies ChooseOnePending
        : null;
    }
    case "SEC_234": { // Bog Down in Procedure — exhaust a unit; disclose Cunning to exhaust another.
      const units234 = AllUnits();
      return units234.length > 0 ? mandatoryUnitTarget(cardId, player, units234.map(u => u.playId)) : null;
    }
    case "HMW_040": { // Talzin's Shuttle — "If an opponent played 2+ cards this phase, you may give 2 Weakness tokens to a unit."
      const foe40 = GetOtherPlayer(player);
      const played40 = game.currentGameState.roundState.cardsPlayedThisPhase.filter(e => e.fromPlayer === foe40).length;
      const units40 = AllUnits();
      return played40 >= 2 && units40.length > 0
        ? optionalTarget(cardId, player, units40.map(u => u.playId), "Give 2 Weakness tokens to a unit?", { yesLabel: "Give Weakness" })
        : null;
    }
    case "LAW_242": { // Improvise (Event) — "Look at the top card of your deck. You may play it.
                      // It costs 1 resource less. If you don't, you may discard it."
                      // Same three-outcome shape as SOR_192 Ezra Bridger, but with a discount:
                      // the discard offer is nested as the PLAY offer's continuation, so it only
                      // appears once the player declines ("if you don't").
      const pState242 = GetPlayer(game.currentGameState, player);
      if (pState242.deck.length === 0) return null;
      const top242 = pState242.deck[pState242.deck.length - 1];
      const cost242 = Math.max(0, playCost(game.currentGameState, player, top242.cardId) - 1);
      const discardStep242 = {
        type: "ability-option" as const,
        cardId: "LAW_242_discard",
        player,
        helperText: `Discard ${CardTitle(top242.cardId)}? (No = leave on top)`,
        yesLabel: "Discard",
        noLabel: "Leave on Top",
        onYes: null,
        continuation: null,
      };
      // Unaffordable even with the discount — skip straight to the discard offer.
      if (spendableFor(game.currentGameState, player) < cost242) return discardStep242;
      return {
        type: "ability-option",
        cardId: "LAW_242",
        player,
        helperText: `Play ${CardTitle(top242.cardId)} for ${cost242} resource(s)?`,
        yesLabel: "Play",
        noLabel: "Skip",
        onYes: null,
        continuation: discardStep242,
      } satisfies AbilityOptionPending;
    }
    case "ASH_082": { // Trexler Armored Marauder — "You may give a Shield token to a unit that costs 3 or less."
      const cheap = AllUnits().filter(u => (CardCost(u.cardId) ?? 0) <= 3);
      return cheap.length > 0
        ? optionalTarget(cardId, player, cheap.map(u => u.playId), "Give a Shield token to a unit that costs 3 or less?", { yesLabel: "Give Shield" })
        : null;
    }
    case "ASH_214": { // Amnesty Officer — "You may exhaust a unit with one or more keywords."
      const keyworded = AllUnits().filter(u => CardKeywords(u.cardId, u.controller, u.playId).size > 0);
      return keyworded.length > 0
        ? optionalTarget(cardId, player, keyworded.map(u => u.playId), "Exhaust a unit with a keyword?", { yesLabel: "Exhaust" })
        : null;
    }
    case "ASH_246": { // Exploit Advantage — "Defeat a friendly upgrade. If you do, draw 2 cards."
      const mine = UpgradesYouControl(game.currentGameState, player);
      return mine.length > 0 ? mandatoryTarget(cardId, player, mine) : null;
    }
    case "ASH_250": { // Imperial Defector — "Look at an opponent's hand."
      const theirs = GetPlayer(game.currentGameState, GetOtherPlayer(player)).hand;
      return theirs.length > 0
        ? { type: "view-cards", cardId, player, helperText: "Your opponent's hand.", cards: theirs.map(c => c.cardId), viewedPlayer: GetOtherPlayer(player), continuation: null }
        : null;
    }
    case "ASH_071": { // Battered Haulcraft — 1 damage to itself and 1 to an enemy space unit.
      const foes = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Space");
      // With no enemy space unit the self-damage is automatic: resolveWhenPlayedTrigger.
      return foes.length > 0 ? { ...mandatoryUnitTarget(cardId, player, foes.map(u => u.playId)), sourcePlayId: playId } : null;
    }
    case "SEC_072": // Scour the Archives — an upgrade from the top 8.
      return searchDeck(cardId, player, 8, "draw", { filter: { type: "Upgrade" }, maxChoices: 1 });
    case "LAW_138": // Undercity Hunting Team — a Bounty Hunter unit from the top 5.
      return searchDeck(cardId, player, 5, "draw", { filter: { type: "Unit", trait: "Bounty Hunter" }, maxChoices: 1 });
    case "LAW_166": // Putting a Team Together — a Vigilance, Aggression or Cunning unit from the top 8.
      return searchDeck(cardId, player, 8, "draw", { filter: { type: "Unit", anyAspect: ["Vigilance", "Aggression", "Cunning"] }, maxChoices: 1 });
    case "SHD_093": // Remnant Reserves — up to 3 units from the top 5.
      return searchDeck(cardId, player, 5, "draw", { filter: { type: "Unit" }, maxChoices: 3 });
    case "SHD_253": { // This Is The Way — up to 2 Mandalorian and/or upgrade cards from the top 8.
      const search = searchDeck(cardId, player, 8, "draw", { maxChoices: 2 });
      if (!search) return null;
      const eligible = search.eligibleChoices.filter(c => CardType(c.cardId) === "Upgrade" || TraitContains(c.cardId, "Mandalorian", player));
      return eligible.length > 0 ? { ...search, eligibleChoices: eligible } : null;
    }
    case "SEC_128": // Convene the Senate — up to 2 Official units from the top 8, and a Spy token.
      CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      return searchDeck(cardId, player, 8, "draw", { filter: { type: "Unit", trait: "Official" }, maxChoices: 2 });
    case "SEC_105": { // Renewed Friendship — return a unit from your discard pile; 2 Spy tokens.
      CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      const returnable = GetPlayer(game.currentGameState, player).discard.filter(c => CardType(c.cardId) === "Unit");
      return returnable.length > 0
        ? { type: "return-from-discard", cardId, player, maxCount: 1, eligiblePlayIds: returnable.map(c => c.playId), continuation: null }
        : null;
    }
    case "TS26_57": { // Mechanize — play a non-Vehicle unit from your discard pile with an Experience token.
      const affordable = GetPlayer(game.currentGameState, player).discard.filter(c => CardType(c.cardId) === "Unit"
        && !TraitContains(c.cardId, "Vehicle", player)
        && spendableFor(game.currentGameState, player) >= playCost(game.currentGameState, player, c.cardId));
      return affordable.length > 0
        ? { type: "return-from-discard", cardId, player, maxCount: 1, eligiblePlayIds: affordable.map(c => c.playId), continuation: null }
        : null;
    }
    case "SEC_141": { // The Galleon — disclose AggressionAggressionVillainy for 3 Spy tokens.
      const needs = ["Aggression", "Aggression", "Villainy"];
      if (!CanDisclose(player, needs)) return null;
      return { type: "ability-option", cardId, player, helperText: "Disclose to create 3 Spy tokens?", yesLabel: "Disclose", noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player, discloseNeeds: needs }, continuation: null } satisfies AbilityOptionPending;
    }
    case "SEC_255": { // Remote Escort Tank — "Give a unit Sentinel for this phase."
      const units = AllUnits();
      return units.length > 0 ? mandatoryUnitTarget(cardId, player, units.map(u => u.playId)) : null;
    }
    case "TS26_67": // Ruping Rider — with 15 or more damage on your base, deal 2 damage to a base.
      return GetPlayer(game.currentGameState, player).base.damage >= 15
        ? mandatoryTarget(cardId, player, ["player1.base", "player2.base"])
        : null;
    case "TS26_53": { // Coruscanti Spy — "Heal 2 damage from each of any number of bases." One yes/no per base.
      const ask = (base: PlayerId, continuation: PendingResolution | null): AbilityOptionPending => ({
        type: "ability-option", cardId: `TS26_53_base${base}`, player,
        helperText: `Heal 2 damage from ${base === player ? "your" : "the opponent's"} base?`,
        yesLabel: "Heal 2", noLabel: "Skip", onYes: null, continuation,
      });
      return ask(player, ask(GetOtherPlayer(player), null));
    }
    case "SEC_196": { // No One Ever Knew — for each friendly Official unit, exhaust an enemy unit.
      const officials = GetUnitsForPlayer(player).filter(u => TraitContains(u.cardId, "Official", player, u.playId)).length;
      const foes = GetUnitsForPlayer(GetOtherPlayer(player));
      const count = Math.min(officials, foes.length);
      if (count === 0) return null;
      return { type: "ability-target", cardId, player, fromPlayIds: foes.map(u => u.playId), needsMultiple: true, maxTargets: count, continuation: null };
    }
    case "TS26_82": { // Evade Arrest — exhaust any number of non-unique units.
      const common = AllUnits().filter(u => !CardIsUnique(u.cardId));
      if (common.length === 0) return null;
      return { type: "ability-target", cardId, player, fromPlayIds: common.map(u => u.playId), needsMultiple: true, maxTargets: common.length, continuation: null };
    }
    case "SEC_235": // The Wrong Ride — exhaust 2 enemy resources.
      for (const r of GetPlayer(game.currentGameState, GetOtherPlayer(player)).resources.filter(r => r.ready).slice(0, 2)) r.ready = false;
      return null;
    case "TS26_81": { // Mislead — a Shield token, then –3/–0.
      const units = AllUnits();
      return units.length > 0 ? mandatoryUnitTarget("TS26_81_shield", player, units.map(u => u.playId)) : null;
    }
    case "TS26_47": { // Take Cover — heal up to 3 and give a Shield token.
      const units = AllUnits();
      return units.length > 0 ? mandatoryUnitTarget(cardId, player, units.map(u => u.playId)) : null;
    }
    case "LAW_165": { // Combat Exercise — exhaust a friendly unit; if you do, 2 Experience tokens.
      const mine = GetUnitsForPlayer(player);
      return mine.length > 0 ? mandatoryUnitTarget(cardId, player, mine.map(u => u.playId)) : null;
    }
    case "LAW_204": { // Every Day, More Lies — each player discards a card.
      const theirs: PendingResolution | null = GetPlayer(game.currentGameState, GetOtherPlayer(player)).hand.length > 0
        ? { type: "discard-from-hand", targetPlayer: GetOtherPlayer(player), count: 1, continuation: null }
        : null;
      return GetPlayer(game.currentGameState, player).hand.length > 0
        ? { type: "discard-from-hand", targetPlayer: player, count: 1, continuation: theirs }
        : theirs;
    }
    case "SHD_156": { // Cripple Authority — draw; an opponent with more resources discards a card.
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 1);
      const foe = GetPlayer(game.currentGameState, GetOtherPlayer(player));
      return foe.resources.length > GetPlayer(game.currentGameState, player).resources.length && foe.hand.length > 0
        ? { type: "discard-from-hand", targetPlayer: GetOtherPlayer(player), count: 1, continuation: null }
        : null;
    }
    case "LOF_175": // Do or Do Not — use the Force to draw 2, otherwise draw 1.
      if (!HasTheForce(player)) {
        DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 1);
        return null;
      }
      return { type: "ability-option", cardId, player, helperText: "Use the Force to draw 2 cards instead of 1?",
        yesLabel: "Use the Force", noLabel: "Draw 1", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "IBH_018":
    case "IBH_045": { // Go for the Legs — "Exhaust an enemy ground unit."
      const ground = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Ground");
      return ground.length > 0 ? mandatoryUnitTarget(cardId, player, ground.map(u => u.playId)) : null;
    }
    case "ASH_233":   // Keep Them Talking — exhaust up to 2 units that each cost 3 or less.
    case "ASH_264": { // A New Order — an Advantage token to each of up to 2 units.
      const eligible = AllUnits().filter(u => cardId !== "ASH_233" || (CardCost(u.cardId) ?? 0) <= 3);
      if (eligible.length === 0) return null;
      return {
        type: "ability-target", cardId, player, fromPlayIds: eligible.map(u => u.playId),
        needsMultiple: true, maxTargets: 2, continuation: null,
      };
    }
    case "ASH_089":   // Perseverance — "Heal 3 damage from a unit and give a Shield token to it."
    case "TS26_71": { // Take Action — "Deal 3 damage to a unit."
      const any = AllUnits();
      return any.length > 0 ? mandatoryUnitTarget(cardId, player, any.map(u => u.playId)) : null;
    }
    case "TS26_72": { // Fervor — "Ready a unit. Deal 3 damage to a unit."
      const any = AllUnits();
      return any.length > 0 ? mandatoryUnitTarget("TS26_72_ready", player, any.map(u => u.playId)) : null;
    }
    case "ASH_091": { // Buy Time — a Mandalorian token with Sentinel for this phase.
      const token = CreateMandalorianToken(game.currentGameState, player, game.gameLog, cardId);
      GrantKeywordForPhase("ASH_091", token, game.gameLog, "Sentinel");
      return null;
    }
    case "TWI_175": // Strategic Analysis — "Draw 3 cards."
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 3);
      return null;
    case "SEC_125": { // Reconnaissance — draw 2 with both a ground and a space unit.
      const own = GetUnitsForPlayer(player);
      if (own.some(u => UnitArenaOf(game.currentGameState, u.playId) === "Ground") && own.some(u => UnitArenaOf(game.currentGameState, u.playId) === "Space")) {
        DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 2);
      }
      return null;
    }
    case "ASH_185": // Intimidation — draw 2 with a unit of 4 or more power.
      if (GetUnitsForPlayer(player).some(u => Unit.FromInterface(u).CurrentPower() >= 4)) {
        DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 2);
      }
      return null;
    case "TWI_100": // Petition the Senate — draw 3 with 3 or more Official units.
      if (GetUnitsForPlayer(player).filter(u => TraitContains(u.cardId, "Official", player, u.playId)).length >= 3) {
        DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 3);
      }
      return null;
    case "TS26_68": // Arms Deal — "You and an opponent each draw 2 cards."
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 2);
      DrawCardsForPlayer(game.currentGameState, game.gameLog, GetOtherPlayer(player), 2);
      return null;
    case "TS26_64": // Urgent Mission — "Deal 2 damage to your base. Draw 2 cards."
      DealDamageToBase(game.currentGameState, player, 2, player);
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 2);
      return null;
    case "IBH_074":
    case "IBH_102": // I Want Proof, Not Leads — "Draw 2 cards, then discard a card from your hand."
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 2);
      return GetPlayer(game.currentGameState, player).hand.length > 0
        ? { type: "discard-from-hand", targetPlayer: player, count: 1, continuation: null }
        : null;
    case "TS26_56": // Galactic Escalation — each player resources the top card of their deck.
      ResourceTopCardOfDeck(game.currentGameState, player, game.gameLog, cardId);
      ResourceTopCardOfDeck(game.currentGameState, GetOtherPlayer(player), game.gameLog, cardId);
      return null;
    case "TS26_48": // Vanquish the Legion — each enemy ground unit gets –2/–2 for this phase.
      for (const u of GetUnitsForPlayer(GetOtherPlayer(player)).filter(x => UnitArenaOf(game.currentGameState, x.playId) === "Ground")) {
        GiveStatModForPhase(cardId, Unit.FromInterface(u), -2, game.gameLog);
      }
      return null;
    case "IBH_009":
    case "IBH_025": { // I've Found Them — reveal 3, draw a unit among them, discard the rest.
      const search = searchDeck(cardId, player, 3, "draw", { filter: { type: "Unit" }, maxChoices: 1 });
      if (!search) DiscardFromTopOfDeck(game.currentGameState, player, 3, game.gameLog, cardId); // no unit revealed
      return search;
    }
    case "ASH_051": { // Reinforcing Light Cruiser — "When Played: You may exhaust a unit."
      return optionalTarget(cardId, player, AllUnits().map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust", noLabel: "Skip" });
    }
    case "SEC_206": { // Emissaries from Ryloth — "When Played: You may give a unit –3/–0 for this phase."
      return optionalTarget(cardId, player, AllUnits().map(u => u.playId), "Give a unit –3/–0 for this phase?", { yesLabel: "Give –3/–0", noLabel: "Skip" });
    }
    case "TS26_42": // Relief Frigate — "Choose a base. Heal 3 damage from each other base."
      return mandatoryTarget(cardId, player, ["player1.base", "player2.base"]);
    case "ASH_255": { // Anakin Skywalker (You Were Right About Me) — "Give a Shield token to another
                      // friendly unit."
      const others255 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others255.length === 0) return null;
      return mandatoryTarget("ASH_255", player, others255.map(u => u.playId));
    }
    case "HMW_052": // A'Koba (Restless Raider) — "Give a unit +2/+0 for this phase." Any unit, himself included.
      return mandatoryTarget("HMW_052", player, AllUnits().map(u => u.playId));
    case "SEC_171": // Punishing One — "When Played/On Attack: You may deal 1 damage to a unit."
      return optionalTarget("SEC_171", player, AllUnits().map(u => u.playId), "Deal 1 damage to a unit?", { yesLabel: "Deal 1" });
    case "LOF_077": { // Crushing Blow — "Defeat a non-leader unit that costs 2 or less."
      const cheap = AllUnits().filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 2
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      return cheap.length === 0 ? null : mandatoryTarget(cardId, player, cheap.map(u => u.playId));
    }
    case "LOF_078": // Whirlwind of Power — "Give a unit –2/–2 (–3/–3 with a Force unit) for this phase."
      return AllUnits().length === 0 ? null : mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    case "LOF_127": // Rampage — "Each friendly Creature unit gets +2/+2 for this phase."
      for (const u of GetUnitsForPlayer(player)) {
        if (TraitContains(u.cardId, "Creature", player, u.playId)) {
          GiveStatModForPhase(cardId, Unit.FromInterface(u), 2, game.gameLog);
        }
      }
      return null;
    case "LOF_173": // Unleash Rage — "Use the Force. If you do, give a friendly unit +3/+0 for this phase."
      if (!HasTheForce(player) || GetUnitsForPlayer(player).length === 0) return null;
      return { type: "ability-option", cardId, player, helperText: "Use the Force to give a friendly unit +3/+0?",
        yesLabel: "Use the Force", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "LOF_221": // Trust Your Instincts — "Use the Force. If you do, attack with a unit…"
      if (!HasTheForce(player) || GetUnitsForPlayer(player, true).length === 0) return null;
      return { type: "ability-option", cardId, player, helperText: "Use the Force to attack with +2/+0 and strike first?",
        yesLabel: "Use the Force", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "LOF_217": { // Force Slow — "Give an exhausted unit –8/–0 for this phase."
      const tired = AllUnits().filter(u => !u.ready);
      return tired.length === 0 ? null : mandatoryTarget(cardId, player, tired.map(u => u.playId));
    }
    case "LOF_241": { // In the Shadows — "Give an Experience token to each of up to 3 friendly units with Hidden."
      const hidden = GetUnitsForPlayer(player).filter(u => HasHidden(u.cardId, u.playId, player));
      return hidden.length === 0 ? null : { type: "give-xp-multiple", cardId, player, maxCount: 3,
        eligiblePlayIds: hidden.map(u => u.playId), continuation: null };
    }
    case "LOF_216": { // Disturbance in the Force — "If a friendly unit left play this phase, the Force is with
                      // you and you may give a Shield token to a unit."
      const left = game.currentGameState.roundState.cardsLeftPlayThisPhase
        .some(e => e.fromPlayer === player && CardType(e.cardId) !== "Upgrade");
      if (!left) return null;
      CreateForceToken(player, game.gameLog, cardId);
      return AllUnits().length === 0 ? null : optionalTarget(cardId, player, AllUnits().map(u => u.playId),
        "Give a Shield token to a unit?", { yesLabel: "Give Shield" });
    }
    case "LOF_226": { // Tip the Scale — "Look at an opponent's hand and discard a non-unit card from it."
      const foe = GetOtherPlayer(player);
      const hand = GetPlayer(game.currentGameState, foe).hand;
      if (hand.length === 0) return null;
      return { type: "peek-hand", peekingPlayer: player, targetPlayer: foe,
        mustDiscard: hand.some(c => CardType(c.cardId) !== "Unit"), discardFilter: "non-unit", continuation: null } satisfies PeekHandPending;
    }
    case "LOF_240": { // Flight of the Inquisitor — "You may return a Force unit and a Lightsaber upgrade from your
                      // discard pile to your hand."
      const eligible = GetPlayer(game.currentGameState, player).discard.filter(c =>
        (CardType(c.cardId) === "Unit" && TraitContains(c.cardId, "Force", player))
        || (CardType(c.cardId) === "Upgrade" && TraitContains(c.cardId, "Lightsaber", player)));
      return eligible.length === 0 ? null : { type: "return-from-discard", cardId, player, maxCount: 2,
        eligiblePlayIds: eligible.map(c => c.playId), optional: true, continuation: null };
    }
    case "LOF_104": { // Luminous Beings — "Put up to 3 Force units from your discard pile on the bottom of your deck…"
      const force = GetPlayer(game.currentGameState, player).discard
        .filter(c => CardType(c.cardId) === "Unit" && TraitContains(c.cardId, "Force", player));
      return force.length === 0 ? null : { type: "return-from-discard", cardId, player, maxCount: 3,
        eligiblePlayIds: force.map(c => c.playId), optional: true, continuation: null };
    }
    case "LOF_177": { // Time of Crisis — "Each player chooses a unit they control. Deal 3 damage to each unit not
                      // chosen this way." The caster picks first; the damage waits for both picks.
      const mine = GetUnitsForPlayer(player);
      if (mine.length > 0) return mandatoryTarget(cardId, player, mine.map(u => u.playId));
      const foe = GetOtherPlayer(player);
      const theirs = GetUnitsForPlayer(foe);
      return theirs.length === 0 ? null : mandatoryTarget("LOF_177_second", foe, theirs.map(u => u.playId));
    }
    case "SEC_076": { // Charged with Murder — "You may disclose VigilanceVigilance. If you do, defeat a damaged
                      // non-leader unit."
      if (!CanDisclose(player, ["Vigilance", "Vigilance"])) return null;
      if (!AllUnits().some(u => u.damage > 0 && !IsLeaderUnit(u))) return null;
      return { type: "ability-option", cardId, player, helperText: "Disclose VigilanceVigilance to defeat a damaged non-leader unit?",
        yesLabel: "Disclose", noLabel: "Skip", onYes: { type: "play-from-hand", cardId, player }, continuation: null } satisfies AbilityOptionPending;
    }
    case "SEC_077": { // Retaliation — "Defeat a unit that dealt damage to a base this phase."
      const guilty = game.currentGameState.roundState.unitsDamagedBaseThisPhase ?? [];
      const targets = AllUnits().filter(u => guilty.includes(u.playId)
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      return targets.length === 0 ? null : mandatoryTarget(cardId, player, targets.map(u => u.playId));
    }
    case "LOF_092": // Point Rain Reclaimer — "If you control a Jedi unit, you may give an Experience token to this unit."
      if (!PlayerHasUnitWithTraitInPlay(player, "Jedi", false, playId)) return null;
      return { type: "ability-option", cardId, player, sourcePlayId: playId, helperText: "Give an Experience token to this unit?",
        yesLabel: "Give XP", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "LOF_111": { // Maz Kanata — "You may attack with a Force unit. It gets +2/+0 for this attack."
      const force = GetUnitsForPlayer(player, true)
        .filter(u => TraitContains(u.cardId, "Force", player, u.playId) && CanUnitAttack(u));
      return force.length === 0 ? null : optionalTarget(cardId, player, force.map(u => u.playId),
        "Attack with a Force unit at +2/+0?", { yesLabel: "Attack" });
    }
    case "LOF_146": // Ki-Adi-Mundi — "You may use the Force. If you do, draw 2 cards."
    case "LOF_156": // Infused Brawler — "You may use the Force. If you do, give 2 Experience tokens to this unit."
    case "LOF_195": { // Vernestra Rwoh — "You may use the Force. If you do, ready this unit."
      if (!HasTheForce(player)) return null;
      const what = cardId === "LOF_146" ? "draw 2 cards" : cardId === "LOF_156" ? "give this unit 2 Experience" : "ready this unit";
      return { type: "ability-option", cardId, player, sourcePlayId: playId, helperText: `Use the Force to ${what}?`,
        yesLabel: "Use the Force", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    }
    case "LOF_150": { // Cin Drallig — "You may play a Lightsaber upgrade from your hand for free on this unit.
                      // If you do, ready him."
      const onHim = GetPlayer(game.currentGameState, player).hand
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => CardType(c.cardId) === "Upgrade" && TraitContains(c.cardId, "Lightsaber", player)
          && !!playId && UpgradeEligibleTargets(c.cardId, game.currentGameState, player).includes(playId));
      return onHim.length === 0 ? null : { type: "play-from-hand", cardId, player, sourcePlayId: playId,
        optional: true, eligibleHandIndices: onHim.map(x => x.i), continuation: null };
    }
    case "LOF_207": // Loth-Cat — "When Played/When Defeated: You may exhaust a ground unit."
      return AllGroundUnits().length === 0 ? null : optionalTarget(cardId, player, AllGroundUnits().map(u => u.playId),
        "Exhaust a ground unit?", { yesLabel: "Exhaust" });
    case "LOF_242": { // Refugee of The Path — "You may give a Shield token to a unit with Sentinel."
      const guards = AllUnits().filter(u => HasSentinel(u.cardId, u.playId, u.controller));
      return guards.length === 0 ? null : optionalTarget(cardId, player, guards.map(u => u.playId),
        "Give a Shield token to a unit with Sentinel?", { yesLabel: "Give Shield" });
    }
    case "LOF_165": { // Asajj Ventress — "When Played/On Attack: Give another friendly Force unit +2/+0 for this phase."
      const force = GetUnitsForPlayer(player)
        .filter(u => u.playId !== playId && TraitContains(u.cardId, "Force", player, u.playId));
      return force.length === 0 ? null : mandatoryTarget(cardId, player, force.map(u => u.playId));
    }
    case "LAW_075": { // Interrogation Droid — "Exhaust an enemy unit. If you do and it costs 3 or less…"
      const foes = GetUnitsForPlayer(GetOtherPlayer(player));
      return foes.length === 0 ? null : mandatoryTarget(cardId, player, foes.map(u => u.playId));
    }
    case "LAW_213": { // Cutthroat Podracer — "You may deal 2 damage to an exhausted ground unit."
      const tired = AllGroundUnits().filter(u => !u.ready); // itself included
      return tired.length === 0 ? null : optionalTarget(cardId, player, tired.map(u => u.playId), "Deal 2 damage to an exhausted ground unit?", { yesLabel: "Deal 2" });
    }
    case "LAW_227": // Rookie Rocket-jumper — "You may pay 1 resource. If you do, Shield this unit."
      return optionalPayResource(cardId, player, "Pay 1 to give this unit a Shield token?", { sourcePlayId: playId });
    case "LAW_257": // Hidden Hand Supplier — "You may pay 1 resource. If you do, Experience to another unit."
      if (!AllUnits().some(u => u.playId !== playId)) return null;
      return optionalPayResource(cardId, player, "Pay 1 to give another unit an Experience token?", { sourcePlayId: playId });
    case "LAW_236": // Bix Caleen — "You may discard a card. If you do, create a Credit token."
      if (GetHand(player).length === 0) return null;
      return { type: "ability-option", cardId, player, helperText: "Discard a card to create a Credit token?", yesLabel: "Discard", noLabel: "Skip",
        onYes: { type: "discard-from-hand", targetPlayer: player, count: 1, thenCreateCreditFor: player, continuation: null }, continuation: null } satisfies AbilityOptionPending;
    case "LAW_240": { // Milodon Rider — "You may return another friendly non-leader unit to its owner's hand."
      const back = GetUnitsForPlayer(player).filter(u => u.playId !== playId && !IsLeaderUnit(u));
      return back.length === 0 ? null : optionalTarget(cardId, player, back.map(u => u.playId), "Return another friendly unit to hand?", { yesLabel: "Return" });
    }
    case "LAW_249": { // Black Sun Cabalist — "Experience to another friendly Underworld unit."
      const crew = GetUnitsForPlayer(player).filter(u => u.playId !== playId && TraitContains(u.cardId, "Underworld", player, u.playId));
      return crew.length === 0 ? null : mandatoryTarget(cardId, player, crew.map(u => u.playId));
    }
    case "LAW_248": // Windfall — "Create 3 Credit tokens."
      for (let i = 0; i < 3; i++) CreateCreditToken(game.currentGameState, player, game.gameLog, cardId);
      return null;
    case "LAW_207": // Attack From All Sides — "Deal 3 damage to a unit" (5 with 4 friendly aspects).
      return AllUnits().length === 0 ? null : mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    case "LOF_071": { // Grappling Guardian — "You may defeat a space unit with 6 or less remaining HP."
      const weak = AllSpaceUnits().filter(u => Unit.FromInterface(u).CurrentHP() <= 6 && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      return weak.length === 0 ? null : optionalTarget(cardId, player, weak.map(u => u.playId), "Defeat a space unit?", { yesLabel: "Defeat" });
    }
    case "LOF_072": // Priestesses of the Force — "You may use the Force. If you do, Shield up to 5 units."
      if (!HasTheForce(player)) return null;
      return { type: "ability-option", cardId, player, helperText: "Use the Force to Shield up to 5 units?", yesLabel: "Use the Force",
        noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "LOF_076": { // Soresu Stance — "Play a Force unit from your hand and give a Shield token to it."
      const playable = GetPlayer(game.currentGameState, player).hand.map((c, i) => ({ c, i }))
        .filter(({ c }) => CardType(c.cardId) === "Unit" && TraitContains(c.cardId, "Force", player)
          && CardIsPlayable(game.currentGameState, player, c.cardId));
      return playable.length === 0 ? null : { type: "play-from-hand", cardId, player, eligibleHandIndices: playable.map(x => x.i), continuation: null };
    }
    case "LOF_099":   // Paladin Training Corvette — Experience to each of up to 3 Force units.
    case "SEC_124": { // Budget Scheming — Experience to each of up to 3 Official units.
      const trait = cardId === "LOF_099" ? "Force" : "Official";
      const picks = AllUnits().filter(u => TraitContains(u.cardId, trait, u.controller, u.playId));
      return picks.length === 0 ? null : { type: "give-xp-multiple", cardId, player, maxCount: 3, eligiblePlayIds: picks.map(u => u.playId), continuation: null };
    }
    case "LOF_174": { // Ataru Onslaught — "Ready a Force unit with 4 or less power."
      const force = AllUnits().filter(u => !u.ready && TraitContains(u.cardId, "Force", u.controller, u.playId) && Unit.FromInterface(u).CurrentPower() <= 4);
      return force.length === 0 ? null : mandatoryTarget(cardId, player, force.map(u => u.playId));
    }
    case "LOF_198": { // Stinger Mantis — "You may deal 2 damage to an exhausted unit."
      const tired = AllUnits().filter(u => !u.ready); // itself included
      return tired.length === 0 ? null : optionalTarget(cardId, player, tired.map(u => u.playId), "Deal 2 damage to an exhausted unit?", { yesLabel: "Deal 2" });
    }
    case "LOF_263": // Last Words — "If a friendly unit was defeated this phase, give 2 Experience to a unit."
      if (!UnitWasDefeatedThisPhase(player) || AllUnits().length === 0) return null;
      return mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    case "SEC_074": // Relief Request — "Heal 3 damage from a unit…"
    case "SEC_091": { // Corporate Warmongering
      const picks = cardId === "SEC_091" ? GetUnitsForPlayer(player) : AllUnits();
      return picks.length === 0 ? null : mandatoryTarget(cardId, player, picks.map(u => u.playId));
    }
    case "SEC_095": { // Theed Security — "If an opponent controls an upgrade, give Experience to a unit."
      if (UpgradesYouControl(game.currentGameState, GetOtherPlayer(player)).length === 0) return null;
      return mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    }
    case "SEC_120": // Naboo Security Force — "You may disclose Command. If you do, Sentinel a friendly unit."
      if (!CanDisclose(player, ["Command"])) return null;
      return { type: "ability-option", cardId, player, helperText: "Disclose Command to give a friendly unit Sentinel?", yesLabel: "Disclose",
        noLabel: "Skip", onYes: { type: "play-from-hand", cardId, player }, continuation: null } satisfies AbilityOptionPending;
    case "SEC_142": // Fulminatrix — "You may deal 4 damage to a ground unit."
      return AllGroundUnits().length === 0 ? null : optionalTarget(cardId, player, AllGroundUnits().map(u => u.playId), "Deal 4 damage to a ground unit?", { yesLabel: "Deal 4" });
    case "SEC_144": { // Tempest Assault — "If you've dealt damage to an enemy base this phase…"
      const foe = GetOtherPlayer(player);
      const dealt = (game.currentGameState.roundState.baseDamagedThisPhase ?? []).some(e => e.byPlayer === player && e.target === foe);
      if (dealt) {
        for (const u of [...GetUnitsForPlayer(foe)].filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Space")) {
          DealDamageToUnit(game.currentGameState, cardId, u.playId, 2, game.gameLog, player);
        }
      }
      return null;
    }
    case "SEC_155": // Alexsandr Kallus — "Deal 2 damage to each of up to 3 ground units."
      return AllGroundUnits().length === 0 ? null : { type: "budget-select", cardId, player,
        eligiblePlayIds: AllGroundUnits().map(u => u.playId), maxCount: 3, continuation: null } satisfies BudgetSelectPending;
    case "SEC_165": { // Academy Disciplinarian — "You may deal 1 to a friendly unit with 2 or less power and ready it."
      const meek = GetUnitsForPlayer(player).filter(u => u.playId !== playId && Unit.FromInterface(u).CurrentPower() <= 2);
      return meek.length === 0 ? null : optionalTarget(cardId, player, meek.map(u => u.playId), "Deal 1 damage and ready a unit?", { yesLabel: "Discipline" });
    }
    case "SEC_189": // Lurking Snub Fighter — "You may exhaust a unit."
      return optionalTarget(cardId, player, AllUnits().map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust" });
    case "SEC_200": // Junior Senator
      return CheapUpgradeBounceOffer(cardId, player);
    case "SEC_202": { // Rebel Propagandist — "Give another friendly unit +1/+0 and Saboteur for this phase."
      const others = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      return others.length === 0 ? null : mandatoryTarget(cardId, player, others.map(u => u.playId));
    }
    case "SEC_241": // Political Bully — "If you control another Official unit, you may deal 2 damage to a ground unit."
    case "SHD_254": { // Bounty Guild Initiate — the same with another Bounty Hunter.
      const trait = cardId === "SEC_241" ? "Official" : "Bounty Hunter";
      if (!GetUnitsForPlayer(player).some(u => u.playId !== playId && TraitContains(u.cardId, trait, player, u.playId))) return null;
      return AllGroundUnits().length === 0 ? null : optionalTarget(cardId, player, AllGroundUnits().map(u => u.playId), "Deal 2 damage to a ground unit?", { yesLabel: "Deal 2" });
    }
    case "SEC_243": { // FN Trooper Corps — "Give an Experience token to another friendly unit."
      const others = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      return others.length === 0 ? null : mandatoryTarget(cardId, player, others.map(u => u.playId));
    }
    case "SEC_246": { // Contempt for Culture — "Deal 2 damage to a non-Vehicle unit. Create a Spy token."
      const picks = AllUnits().filter(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      if (picks.length > 0) return mandatoryTarget(cardId, player, picks.map(u => u.playId));
      CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      return null;
    }
    case "SEC_247": { // Evil is Everywhere — cost ≤ the Villainy icons among friendly units.
      const icons = GetUnitsForPlayer(player).flatMap(u => CardAspects(u.cardId)).filter(a => a === "Villainy").length;
      const picks = AllUnits().filter(u => (CardCost(u.cardId) ?? 0) <= icons && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      return picks.length === 0 ? null : mandatoryTarget(cardId, player, picks.map(u => u.playId));
    }
    case "SEC_253": { // Covert Operative — "This unit captures an enemy non-leader unit that costs 2 or less."
      const gs = game.currentGameState;
      const picks = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 2
        && !UnitImmuneToEnemyCapture(u) && UnitArenaOf(gs, u.playId) === "Ground");
      return picks.length === 0 ? null : { ...mandatoryTarget(cardId, player, picks.map(u => u.playId)), sourcePlayId: playId };
    }
    case "SEC_254": { // Heroic ARC-170 — "If you control a damaged unit, you may deal 2 damage to an enemy unit."
      if (!GetUnitsForPlayer(player).some(u => u.damage > 0)) return null;
      const foes = GetUnitsForPlayer(GetOtherPlayer(player));
      return foes.length === 0 ? null : optionalTarget(cardId, player, foes.map(u => u.playId), "Deal 2 damage to an enemy unit?", { yesLabel: "Deal 2" });
    }
    case "TWI_055": // Equalize
    case "SEC_130": // Ferrix Uprising
      return AllUnits().length === 0 ? null : mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    case "TWI_088": { // Reprocess — up to 4 units from your discard pile.
      const units = GetPlayer(game.currentGameState, player).discard.filter(c => CardType(c.cardId) === "Unit");
      return units.length === 0 ? null : { type: "return-from-discard", cardId, player, maxCount: 4,
        eligiblePlayIds: units.map(c => c.playId), optional: true, continuation: null };
    }
    case "TWI_102": // Manufactured Soldiers
      return { type: "choose-one", cardId, player, options: [
        { id: "clones", label: "Create 2 Clone Troopers" }, { id: "droids", label: "Create 3 Battle Droids" }], continuation: null };
    case "TWI_181": // Elite P-38 Starfighter — "You may deal 1 damage to a unit."
      return optionalTarget(cardId, player, AllUnits().map(u => u.playId), "Deal 1 damage to a unit?", { yesLabel: "Deal 1" });
    case "TWI_191": { // Wolf Pack Escort
      const back = GetUnitsForPlayer(player).filter(u => u.playId !== playId && !IsLeaderUnit(u)
        && !TraitContains(u.cardId, "Vehicle", player, u.playId));
      return back.length === 0 ? null : optionalTarget(cardId, player, back.map(u => u.playId), "Return a friendly unit to hand?", { yesLabel: "Return" });
    }
    case "TWI_199": { // Clear the Field
      const picks = AllUnits().filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 3);
      return picks.length === 0 ? null : mandatoryTarget(cardId, player, picks.map(u => u.playId));
    }
    case "TWI_200": { // Creative Thinking — "Exhaust a non-unique unit. Create a Clone Trooper token."
      const picks = AllUnits().filter(u => !CardIsUnique(u.cardId));
      if (picks.length > 0) return mandatoryTarget(cardId, player, picks.map(u => u.playId));
      CreateCloneTrooper(game.currentGameState, player, game.gameLog, cardId);
      return null;
    }
    case "TWI_212": // Freelance Assassin — "You may pay 2 resources. If you do, deal 2 damage to a unit."
      if (spendableFor(game.currentGameState, player) < 2) return null;
      return { type: "ability-option", cardId, player, helperText: "Pay 2 to deal 2 damage to a unit?", yesLabel: "Pay 2",
        noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "TWI_221": { // In Pursuit — "Exhaust a friendly unit. If you do, exhaust an enemy unit."
      const ready = GetUnitsForPlayer(player, true);
      return ready.length === 0 ? null : mandatoryTarget(cardId, player, ready.map(u => u.playId));
    }
    case "TWI_222": { // Political Pressure — the opponent may discard at random; if not, 2 Battle Droids.
      const foe = GetOtherPlayer(player);
      if (GetPlayer(game.currentGameState, foe).hand.length === 0) {
        for (let i = 0; i < 2; i++) CreateBattleDroid(game.currentGameState, player, game.gameLog, cardId);
        return null;
      }
      return { type: "ability-option", cardId, player: foe, helperText: "Discard a random card? If not, your opponent creates 2 Battle Droids.",
        yesLabel: "Discard", noLabel: "Keep", onYes: null, continuation: null } satisfies AbilityOptionPending;
    }
    case "TWI_223": { // Unmasking the Conspiracy — discard a card, then look at their hand and discard one.
      if (GetHand(player).length === 0) return null;
      const foe = GetOtherPlayer(player);
      const peek: PeekHandPending | null = GetPlayer(game.currentGameState, foe).hand.length === 0 ? null
        : { type: "peek-hand", peekingPlayer: player, targetPlayer: foe, mustDiscard: true, continuation: null };
      return { type: "discard-from-hand", targetPlayer: player, count: 1, continuation: peek };
    }
    case "TWI_227": { // Prisoner of War — a friendly unit captures an enemy non-leader, non-Vehicle unit.
      const captors = GetUnitsForPlayer(player).filter(u => prisonerVictims(u).length > 0);
      return captors.length === 0 ? null : mandatoryTarget(cardId, player, captors.map(u => u.playId));
    }
    case "TWI_238": { // Merciless Contest — each player chooses a non-leader unit they control.
      const mine = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      if (mine.length > 0) return mandatoryTarget(cardId, player, mine.map(u => u.playId));
      const foe = GetOtherPlayer(player);
      const theirs = GetUnitsForPlayer(foe).filter(u => !IsLeaderUnit(u));
      return theirs.length === 0 ? null : mandatoryTarget("TWI_238_second", foe, theirs.map(u => u.playId));
    }
    case "TWI_239": { // Execute Order 66 — 6 to each Jedi; a Clone Trooper for each one that falls.
      const gs = game.currentGameState;
      const jedi = AllUnits().filter(u => TraitContains(u.cardId, "Jedi", u.controller, u.playId));
      for (const u of jedi) DealDamageToUnit(gs, cardId, u.playId, 6, game.gameLog, player);
      for (const u of jedi) {
        const after = GetUnitByPlayId(gs, u.playId);
        if (after && Unit.FromInterface(after).CurrentHP() <= 0) CreateCloneTrooper(gs, after.controller, game.gameLog, cardId);
      }
      return null;
    }
    case "SEC_229": { // Catch Unawares — "Attack with a unit."
      const ready = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      return ready.length === 0 ? null : mandatoryTarget(cardId, player, ready.map(u => u.playId));
    }
    case "SEC_236": { // Undercover Operation — "Ready a unit that was played this phase."
      const played = new Set(game.currentGameState.roundState.cardsPlayedThisPhase.map(c => c.playId));
      const picks = AllUnits().filter(u => played.has(u.playId));
      return picks.length === 0 ? null : mandatoryTarget(cardId, player, picks.map(u => u.playId));
    }
    case "LAW_264":   // From a Certain Point of View — ignoring aspect penalties.
    case "SEC_257": { // Restore Freedom — 1 less per friendly Heroism icon.
      const gs = game.currentGameState;
      const icons = GetUnitsForPlayer(player).flatMap(u => CardAspects(u.cardId)).filter(a => a === "Heroism").length;
      const playable = GetPlayer(gs, player).hand.map((c, i) => ({ c, i })).filter(({ c }) =>
        (cardId === "LAW_264" || CardType(c.cardId) === "Unit")
        && CardIsPlayable(gs, player, c.cardId, cardId === "LAW_264" ? aspectPenalty(gs, player, c.cardId) : icons));
      return playable.length === 0 ? null : { type: "play-from-hand", cardId, player, eligibleHandIndices: playable.map(x => x.i), continuation: null };
    }
    case "LOF_101": // Yoda — "You may use the Force. If you do, heal 5 damage from a base."
      if (!HasTheForce(player)) return null;
      return { type: "ability-option", cardId, player, helperText: "Use the Force to heal 5 damage from a base?", yesLabel: "Use the Force",
        noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "LOF_125": { // The Burden of Masters — bottom a Force unit first.
      const force = GetPlayer(game.currentGameState, player).discard.filter(c => CardType(c.cardId) === "Unit" && TraitContains(c.cardId, "Force", player));
      return force.length === 0 ? null : { type: "return-from-discard", cardId, player, maxCount: 1, eligiblePlayIds: force.map(c => c.playId), continuation: null };
    }
    case "LOF_248": { // Jocasta Nu — move a friendly upgrade on a friendly unit to another unit.
      const movable = GetUnitsForPlayer(player).flatMap(h => h.upgrades.filter(u => u.controller === player && jocastaDestinations(u.cardId, h.playId, player).length > 0).map(u => u.playId));
      return movable.length === 0 ? null : optionalTarget(cardId, player, movable, "Move a friendly upgrade to another unit?", { yesLabel: "Move" });
    }
    case "SEC_127": // Charged with Corruption
      if (!CanDisclose(player, ["Command", "Command"]) || GetUnitsForPlayer(player).length === 0) return null;
      return { type: "ability-option", cardId, player, helperText: "Disclose CommandCommand to capture a unit?", yesLabel: "Disclose", noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player, discloseNeeds: ["Command", "Command"] }, continuation: null } satisfies AbilityOptionPending;
    case "SEC_139": { // Miraj Scintel — "You may deal 3 damage to an undamaged unit."
      const fresh = AllUnits().filter(u => u.damage === 0 && u.playId !== playId);
      return fresh.length === 0 ? null : optionalTarget(cardId, player, fresh.map(u => u.playId), "Deal 3 damage to an undamaged unit?", { yesLabel: "Deal 3" });
    }
    case "SEC_172": { // Cinta Kaz — "You may attack with a unit."
      const ready = GetUnitsForPlayer(player, true).filter(u => u.playId !== playId && CanUnitAttack(u));
      return ready.length === 0 ? null : optionalTarget(cardId, player, ready.map(u => u.playId), "Attack with a unit?", { yesLabel: "Attack" });
    }
    case "SEC_177": { // It's Not Over Yet — ready a unit that neither attacked nor entered; create a Spy.
      const rs = game.currentGameState.roundState;
      const busy = new Set([...rs.unitsAttackedThisPhase, ...rs.cardsEnteredPlayThisPhase].map(e => e.playId));
      const picks = AllUnits().filter(u => !u.ready && !busy.has(u.playId));
      CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      return picks.length === 0 ? null : optionalTarget(cardId, player, picks.map(u => u.playId), "Ready a unit?", { yesLabel: "Ready" });
    }
    case "SEC_228": { // Accelerate Our Plans — exhaust a friendly unit first.
      const ready = GetUnitsForPlayer(player, true);
      return ready.length === 0 ? null : mandatoryTarget(cardId, player, ready.map(u => u.playId));
    }
    case "SEC_233": { // Beguile — look at their hand, then bounce a unit costing 6 or less.
      const foe = GetOtherPlayer(player);
      const picks = GetUnitsForPlayer(foe).filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 6 && !UnitImmuneToEnemyBounce(u));
      const bounce = picks.length === 0 ? null : mandatoryTarget(cardId, player, picks.map(u => u.playId));
      return GetPlayer(game.currentGameState, foe).hand.length === 0 ? bounce
        : { type: "peek-hand", peekingPlayer: player, targetPlayer: foe, mustDiscard: false, continuation: bounce } satisfies PeekHandPending;
    }
    case "SHD_227": // Look the Other Way
      return AllUnits().length === 0 ? null : mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    case "SHD_232": { // Relentless Pursuit
      const captors = GetUnitsForPlayer(player).filter(u => pursuitVictims(u).length > 0
        || TraitContains(u.cardId, "Bounty Hunter", player, u.playId));
      return captors.length === 0 ? null : mandatoryTarget(cardId, player, captors.map(u => u.playId));
    }
    case "SEC_106": { // Dismantle the Conspiracy
      const captors = GetUnitsForPlayer(player).filter(u => captureVictims(u).some(v => Unit.FromInterface(v).CurrentHP() <= 7));
      return captors.length === 0 ? null : mandatoryTarget(cardId, player, captors.map(u => u.playId));
    }
    case "SEC_169": { // AAT Incinerator — 1 damage to each of up to 4 other ground units.
      const others = AllGroundUnits().filter(u => u.playId !== playId);
      if (others.length === 0) return { type: "budget-select", cardId, player, eligiblePlayIds: [], maxCount: 4, continuation: null } satisfies BudgetSelectPending;
      return { type: "budget-select", cardId, player, eligiblePlayIds: others.map(u => u.playId), maxCount: 4, continuation: null } satisfies BudgetSelectPending;
    }
    case "TS26_18": // Jendirian Valley — "Search the top 8 cards of your deck for a card and resource it."
      return searchDeck(cardId, player, 8, "resource", { maxChoices: 1 });
    case "TWI_125": { // The Clone Wars — pay any number of resources.
      const max = spendableFor(game.currentGameState, player);
      return { type: "choose-one", cardId, player, options: Array.from({ length: max + 1 }, (_, i) => ({ id: `${i}`, label: `${i}` })), continuation: null };
    }
    case "TWI_146": // Steela Gerrera
      return { type: "ability-option", cardId, player, helperText: "Deal 2 damage to your base to search for a Tactic card?", yesLabel: "Search",
        noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "TWI_151": { // Resolute — 2 damage to an enemy unit and each enemy copy of it.
      const foes = GetUnitsForPlayer(GetOtherPlayer(player));
      return foes.length === 0 ? null : mandatoryTarget(cardId, player, foes.map(u => u.playId));
    }
    case "LAW_205":   // Flash the Vents
    case "SEC_157": { // One Way Out
      const ready = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      return ready.length === 0 ? null : mandatoryTarget(cardId, player, ready.map(u => u.playId));
    }
    case "HMW_092": // Starlit Purrgil — "You may exhaust a unit."
      return optionalTarget("HMW_092", player, AllUnits().map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust", noLabel: "Skip" });
    case "IC27_155": // Han Solo (Gamblin' Man) — "Search the top 10 cards of your deck for a card and draw it,
                     // then discard a random card from your hand." The discard follows the draw in the
                     // deck-search handler; with an empty deck there is no search and the trigger does it.
      return searchDeck(cardId, player, 10, "draw", { maxChoices: 1 });
    case "LAW_136": // Syndicate Spice Runner — "Search the top 3 cards of your deck for an Underworld unit, reveal it, and draw it."
      return searchDeck(cardId, player, 3, "draw", { filter: { type: "Unit", trait: "Underworld" }, maxChoices: 1 });
    case "HMW_085": // Remote Scout — "Search the top 8 cards of your deck for an upgrade, reveal it, and draw it."
      return searchDeck(cardId, player, 8, "draw", { filter: { type: "Upgrade" }, maxChoices: 1 });
    case "LAW_145": // R2-D2 (Part of the Plan) — "Search the top 5 cards for a unit that shares an aspect with a friendly unit."
      return searchDeck(cardId, player, 5, "draw", {
        filter: { type: "Unit", anyAspect: [...DistinctAspectsAmongUnits(player)] }, maxChoices: 1,
      });
    case "LAW_063": // L3-37 (Radical Instigator) — "Search the top 10 cards for any number of Droid units with combined cost 5 or less and play each for free."
      return searchDeck(cardId, player, 10, "play", { filter: { type: "Unit", trait: "Droid" }, maxCombinedCost: 5, costModifier: "free" });
    case "LAW_124": { // Industrious Team — "You may defeat a non-leader unit with 4 or less remaining HP." Either side.
      const doomed124 = DefeatableNonLeaderUnitsAtOrBelowHp(player, 4);
      if (doomed124.length === 0) return null;
      return optionalTarget(cardId, player, doomed124.map(u => u.playId),
        "Defeat a non-leader unit with 4 or less remaining HP?", { yesLabel: "Defeat" });
    }
    case "JTL_219": { // Rafa Martez — "Deal 1 damage to a friendly unit and ready a resource." (On Attack shares the effect.)
      const friendly219 = GetUnitsForPlayer(player);
      if (friendly219.length === 0) return null;
      return mandatoryTarget("JTL_219", player, friendly219.map(u => u.playId));
    }
    case "HMW_231": // Dragonboat Freighter — "You may give a Weakness token to a unit. If it's a <uq> unit, exhaust it."
      return optionalTarget("HMW_231", player, AllUnits().map(u => u.playId), "Give a Weakness token to a unit?", { yesLabel: "Give Weakness", noLabel: "Skip" });
    case "HMW_197": { // Cid Scaleback — "An opponent chooses a unit they control. Give a Weakness token to it."
      const foe197 = GetOtherPlayer(player);
      const theirs197 = GetUnitsForPlayer(foe197);
      if (theirs197.length === 0) return null;
      return mandatoryTarget("HMW_197", foe197, theirs197.map(u => u.playId)); // the OPPONENT answers
    }
    case "HMW_200": { // Rish Loo — "Take control of an enemy non-leader unit with a Weakness token on it."
      const stealable200 = GetUnitsForPlayer(GetOtherPlayer(player))
        .filter(u => !IsLeaderUnit(u) && u.upgrades.some(x => x.cardId === "HMW_T02"));
      if (stealable200.length === 0) return null;
      return mandatoryTarget("HMW_200", player, stealable200.map(u => u.playId));
    }
    case "HMW_244": // Separatist Harbinger (When Played half; On Attack shares the builder)
      return buildHarbingerPick(player, null);
    case "HMW_091": // Pelta Relief Frigate — "Heal 2 damage from a friendly base and 2 damage from a friendly
                    // unit." The base heal rides on the unit pick (applyAbilityEffect), because this runs
                    // twice for a unit and a base heal here would double. The Frigate itself is always a legal unit.
      return mandatoryTarget("HMW_091", player, GetUnitsForPlayer(player).map(u => u.playId));
    case "HMW_136": { // Lifetree Caravan — "If you control 3 or more units (including this one), you may
                      // resource the top card of your deck."
      if (GetUnitsForPlayer(player).length < 3) return null;
      if (GetPlayer(game.currentGameState, player).deck.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "HMW_136",
        player,
        sourcePlayId: playId,
        helperText: "Resource the top card of your deck?",
        yesLabel: "Resource",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "HMW_079": // Radiant VII (Negotiating for Naboo) — "You may deal 3 damage to this unit. If you do, give a Shield token to it."
      return {
        type: "ability-option",
        cardId: "HMW_079",
        player,
        sourcePlayId: playId,
        helperText: "Deal 3 damage to this unit to give it a Shield token?",
        yesLabel: "Deal 3",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    case "HMW_180": { // Stormchaser — "You may reveal a Disaster card from your hand. If you do…, draw a card."
                      // Offered only when the discard pile has no Disaster (that case draws on its own, in
                      // resolveWhenPlayedTrigger, and a reveal would add nothing).
      const pState180 = GetPlayer(game.currentGameState, player);
      if (pState180.discard.some(c => CardTraits(c.cardId).includes("Disaster"))) return null;
      if (!pState180.hand.some(c => CardTraits(c.cardId).includes("Disaster"))) return null;
      return {
        type: "ability-option",
        cardId: "HMW_180",
        player,
        sourcePlayId: playId,
        helperText: "Reveal a Disaster card from your hand to draw a card?",
        yesLabel: "Reveal",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "LAW_151": { // Profiteering Hunter — "Another friendly unit gets +1/+1 for this phase."
      const others151 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others151.length === 0) return null;
      return mandatoryTarget("LAW_151", player, others151.map(u => u.playId));
    }
    case "LAW_167": // Common Cause (Event) — "Give a unit +1/+1 for this phase for each different aspect among units you control."
      return mandatoryTarget("LAW_167", player, AllUnits().map(u => u.playId));
    case "JTL_193": { // I Have You Now (Event) — "Attack with a Vehicle unit. Prevent all damage
                      // that would be dealt to it during this attack." Vehicle-only, unlike the
                      // otherwise identical ASH_184 Follow Me.
      const vehicles193 = GetUnitsForPlayer(player, true)
        .filter(u => UnitTraits(u).includes("Vehicle") && CanUnitAttack(u));
      if (vehicles193.length === 0) return null;
      return mandatoryTarget("JTL_193", player, vehicles193.map(u => u.playId));
    }
    case "SEC_232": { // Kreia's Whispers (Event) — "Draw 3 cards, then put a card from your hand
                      // on the top of your deck and another card from your hand on the bottom of
                      // your deck." Both placements are mandatory with fixed destinations, so this
                      // is two sequential hand picks rather than a top-or-bottom choice.
      DrawCardsForPlayer(game.currentGameState, game.gameLog, player, 3); // one draw event, not three
      return buildKreiaHandPick(player, "top");
    }
    case "SHD_214": { // Frontier Trader — "When Played: You may return a resource you control to
                      // its owner's hand. If you do, you may put the top card of your deck into
                      // play as a resource." The second may is nested inside the first, so it is
                      // built only once the return has actually resolved (see applyAbilityEffect).
      const resources214 = GetPlayer(game.currentGameState, player).resources;
      if (resources214.length === 0) return null;
      return optionalTarget("SHD_214", player, resources214.map(r => r.playId),
        "Return a resource you control to its owner's hand?", { yesLabel: "Return", noLabel: "Skip" });
    }
    case "LAW_059": { // Highsinger — "When Played: Give an Experience token to another friendly
                      // Command unit." Note the aspect here is Command; the When Defeated half
                      // uses Aggression instead.
      const command059 = GetUnitsForPlayer(player)
        .filter(u => u.playId !== playId && CardAspects(u.cardId).includes("Command"));
      if (command059.length === 0) return null;
      return mandatoryTarget("LAW_059", player, command059.map(u => u.playId));
    }
    case "LOF_255": { // Curious Flock — "When Played: Pay up to 6 resources. For each resource
                      // paid this way, give an Experience token to this unit."
      if (!playId) return null;
      return buildPayForExperiencePrompt("LOF_255", player, playId, 6);
    }
    case "LOF_082": // Vaneé — When Played/On Attack: may defeat an XP token on a friendly unit, then give one to a friendly unit.
      return buildVaneeAbility(player, null);
    case "SEC_244": // Darth Nihilus — When Played/On Attack: 3 damage to the lowest-HP other unit.
      return buildNihilusAbility(player, playId, null);
    case "ASH_132": { // Queen Soruna — When Played/On Attack: may reveal a unit from hand; if you
                      // do, deal 3 damage to a unit with the same cost as the revealed unit.
      const pStateQueen = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      if (!pStateQueen.hand.some(c => CardType(c.cardId) === "Unit")) return null;
      return {
        type: "ability-option",
        player: player,
        cardId: "ASH_132",
        sourcePlayId: playId,
        helperText: "Reveal a unit from your hand to deal 3 damage to a unit with the same cost?",
        yesLabel: "Reveal",
        noLabel: "Skip",
        onYes: {
          type: "play-from-hand",
          cardId: "ASH_132",
          player,
        },
        continuation: null,
      };
    }
    case "ASH_235": { // Sense Through the Force (Event) — "Choose a number, then search the top 5
                      // cards of your deck for a card, reveal it, and draw it. If its cost is the
                      // chosen number, you may give 3 Advantage tokens to a Force unit."
                      // The number is picked first, as an Option prompt over the printable costs.
      return {
        type: "choose-one",
        cardId: "ASH_235",
        player,
        options: CostNumberOptions(),
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "ASH_186": { // Treacherous Minefield (Event) — "Choose an arena. For this phase, each unit
                      // in that arena gains: 'On Attack: Deal 2 damage to this unit.'"
                      // The chosen arena rides on the effect's `value` (0 = Ground, 1 = Space).
      return {
        type: "choose-one",
        cardId: "ASH_186",
        player,
        options: [
          { id: "ground", label: "Ground arena" },
          { id: "space", label: "Space arena" },
        ],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "ASH_184": { // Follow Me (Event) — "Attack with a unit. After completing the attack, give
                      // 3 Advantage tokens to a unit."
      const attackers184 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers184.length === 0) return null;
      return mandatoryTarget("ASH_184", player, attackers184.map(u => u.playId));
    }
    case "ASH_234": { // Masterstroke (Event) — "Attack with a unit. It gets +1/+0 for this attack
                      // for each unit the defending player controls in its arena."
      const attackers234 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers234.length === 0) return null;
      return mandatoryTarget("ASH_234", player, attackers234.map(u => u.playId));
    }
    case "ASH_257": { // Choose Your Path (Event) — "Choose one: If you control a Force unit, heal 5
                      // damage from your base. / If you control a Mandalorian unit, create a
                      // Mandalorian token and give an Advantage token to it."
                      // Each mode is offered only while its condition holds.
      const options257: { id: string; label: string }[] = [];
      if (PlayerHasUnitWithTraitInPlay(player, "Force")) {
        options257.push({ id: "heal", label: "Heal 5 damage from your base" });
      }
      if (PlayerHasUnitWithTraitInPlay(player, "Mandalorian")) {
        options257.push({ id: "mandalorian", label: "Create a Mandalorian token with an Advantage token" });
      }
      if (options257.length === 0) return null;
      return {
        type: "choose-one",
        cardId: "ASH_257",
        player,
        options: options257,
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "ASH_247": { // One Must Destroy to Create (Event) — "Defeat a friendly non-leader unit.
                      // Then, you may play that unit from your discard pile for free."
      const friendly247 = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      if (friendly247.length === 0) return null;
      return mandatoryTarget("ASH_247", player, friendly247.map(u => u.playId));
    }
    case "ASH_211": { // Fateful Goodbye (Event) — "If a friendly unit left play this phase,
                      // distribute 3 Advantage tokens among friendly units. If a friendly leader
                      // unit left play this phase, distribute 5 Advantage tokens instead."
      const gs211 = game.currentGameState;
      const left211 = gs211.roundState.cardsLeftPlayThisPhase.filter(c => c.fromPlayer === player);
      if (left211.length === 0) return null;
      const total211 = left211.some(c => CardIsLeader(c.cardId)) ? 5 : 3;
      const friendly211 = GetUnitsForPlayer(player);
      if (friendly211.length === 0) return null; // nothing left to receive the tokens
      return {
        type: "spread-tokens",
        cardId: "ASH_211",
        player,
        totalTokens: total211,
        optional: false,
        eligiblePlayIds: friendly211.map(u => u.playId),
        continuation: null,
      } satisfies SpreadTokensPending;
    }
    case "ASH_232": { // Full of Surprises (Event) — "Return an upgrade that costs 2 or less to its
                      // owner's hand." + "Give a Shield token to a unit." Two independent mandatory
                      // clauses: each is skipped only when it has no legal target.
      const cheapUpgrades232 = AllUnits().flatMap(u =>
        u.upgrades
          .filter(upg => !IsTokenUpgrade(upg.cardId) && (CardCost(upg.cardId) ?? 0) <= 2)
          .map(upg => upg.playId),
      );
      const units232 = AllUnits();
      const shieldStep232 = units232.length > 0
        ? mandatoryTarget("ASH_232_shield", player, units232.map(u => u.playId))
        : null;
      if (cheapUpgrades232.length === 0) return shieldStep232;
      return mandatoryTarget("ASH_232_upgrade", player, cheapUpgrades232, shieldStep232);
    }
    case "SEC_040": { // Emergency Powers (Event) — "Choose a non-leader unit and pay any number of
                      // resources. For each resource paid this way, give an Experience token to the
                      // chosen unit." The payment prompt follows once the target is picked.
      const nonLeaders040 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (nonLeaders040.length === 0) return null;
      return mandatoryTarget("SEC_040", player, nonLeaders040.map(u => u.playId));
    }
    case "ASH_200": { // Rehabilitation (Event) — "Choose a non-leader unit. Give that unit –3/–0 for
                      // this phase, then take control of it. At the start of the regroup phase, its
                      // owner takes control of it."
      const nonLeaders200 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (nonLeaders200.length === 0) return null;
      return mandatoryTarget("ASH_200", player, nonLeaders200.map(u => u.playId));
    }
    case "ASH_231": { // Diplomatic Pageantry (Event) — "Exhaust a friendly unit and an enemy unit.
                      // If you do, give 2 Advantage tokens to that friendly unit." Both halves are
                      // required, so the whole event fizzles unless each side has a unit.
      const friendly231 = GetUnitsForPlayer(player);
      const enemy231 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (friendly231.length === 0 || enemy231.length === 0) return null;
      return mandatoryTarget("ASH_231_friendly", player, friendly231.map(u => u.playId));
    }
    case "ASH_236": { // Far Far Away (Event) — "Return a friendly non-leader unit to its owner's
                      // hand. If you do, return an enemy non-leader unit to its owner's hand."
      const friendly236 = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      if (friendly236.length === 0) return null;
      return mandatoryTarget("ASH_236_friendly", player, friendly236.map(u => u.playId));
    }
    case "ASH_163": { // Reckless Sacrifice (Event) — "Discard a unit from your hand. Deal 5 damage
                      // to a unit that costs more than the discarded card." The legal targets
                      // depend on which unit was discarded, so they are computed in the handler.
      const hand163 = GetPlayer(game.currentGameState, player).hand;
      if (!hand163.some(c => CardType(c.cardId) === "Unit")) return null;
      return { type: "play-from-hand", cardId: "ASH_163", player };
    }
    case "TWI_099": { // Synchronized Strike (Event) — "Deal damage to an enemy unit equal to the
                      // number of units you control in its arena." Which arena is counted depends
                      // on the chosen target, so the amount is worked out in the handler.
      const enemy099 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemy099.length === 0) return null;
      return mandatoryTarget("TWI_099", player, enemy099.map(u => u.playId));
    }
    case "LOF_176": { // Lightsaber Throw (Event) — "Discard a Lightsaber card from your hand. If you
                      // do, deal 4 damage to a ground unit and draw a card." The discard is the
                      // ability's condition, not a cost: with no Lightsaber in hand the event is
                      // still playable and simply does nothing.
      const hand176 = GetPlayer(game.currentGameState, player).hand;
      if (!hand176.some(c => TraitContains(c.cardId, "Lightsaber", player))) return null;
      return { type: "play-from-hand", cardId: "LOF_176", player };
    }
    case "ASH_187": { // Reckoning (Event) — "Deal damage to a unit equal to the total amount of
                      // damage on all units you control." The amount is read when the target
                      // resolves, so a unit dying in between cannot inflate it.
      const allUnits187 = AllUnits();
      if (allUnits187.length === 0) return null;
      return mandatoryTarget("ASH_187", player, allUnits187.map(u => u.playId));
    }
    case "ASH_146": { // Justifier — When Played/On Attack: may deal 1 damage to a unit; if
                      // defeated this way, give an Advantage token to a unit.
      const allUnits146 = AllUnits();
      if (allUnits146.length === 0) return null;
      return optionalTarget("ASH_146", player, allUnits146.map(u => u.playId),
        "Deal 1 damage to a unit?", { yesLabel: "Deal 1" });
    }
    case "ASH_174": { // StarFortress Heavy Bomber — When Played: may deal 6 damage to a non-unique ground unit.
      const nonUniqueGround174 = AllGroundUnits().filter(u => !CardIsUnique(u.cardId));
      if (nonUniqueGround174.length === 0) return null;
      return optionalTarget("ASH_174", player, nonUniqueGround174.map(u => u.playId),
        "Deal 6 damage to a non-unique ground unit?", { yesLabel: "Deal 6" });
    }
    case "ASH_171": { // Pegasus Tri-Wing — may defeat a friendly upgrade; if you do, ready this unit.
      const friendlyUpgrades171 = GetUnitsForPlayer(player).flatMap(u => u.upgrades.map(upg => upg.playId));
      if (friendlyUpgrades171.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "ASH_171",
        player,
        sourcePlayId: playId,
        helperText: "Defeat a friendly upgrade to ready this unit?",
        yesLabel: "Defeat",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "ASH_171",
          player,
          sourcePlayId: playId,
          fromPlayIds: friendlyUpgrades171,
          continuation: null,
        } satisfies AbilityTargetPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "ASH_170": { // Desert Sharpshooter — When Played: may deal 2 damage to an upgraded ground unit.
      const upgradedGround170 = AllGroundUnits().filter(u => u.upgrades.length > 0);
      if (upgradedGround170.length === 0) return null;
      return optionalTarget("ASH_170", player, upgradedGround170.map(u => u.playId),
        "Deal 2 damage to an upgraded ground unit?", { yesLabel: "Deal 2" });
    }
    case "ASH_167": { // Flarestar Attack Shuttle — When Played/When Defeated: may give an Advantage token to a unit.
      const allUnits167 = AllUnits();
      if (allUnits167.length === 0) return null;
      return optionalTarget("ASH_167", player, allUnits167.map(u => u.playId),
        "Give an Advantage token to a unit?", { yesLabel: "Give token" });
    }
    case "ASH_158": { // Han Solo — deal 3 damage to this unit, then give 3 Advantage tokens to a unit.
      // The damage lands before the choice (it can defeat him, and he is a legal target), so it
      // stays here — but once per play: a unit's When Played runs twice when it is bagged (Ambush),
      // a preview then the real run, and the second pass must not deal another 3.
      const gs158 = game.currentGameState;
      const dealt158 = !!playId && gs158.currentEffects.some(
        e => e.cardId === "ASH_158_self_damage" && e.targetPlayId === playId);
      const self158 = playId && !dealt158 ? GetUnitByPlayId(gs158, playId) : undefined;
      if (self158) {
        gs158.currentEffects.push({ cardId: "ASH_158_self_damage", duration: "Phase", affectedPlayer: player, targetPlayId: self158.playId });
        DealDamageToUnit(gs158, "ASH_158", self158.playId, 3, game.gameLog);
      }
      const allUnits158 = AllUnits();
      if (allUnits158.length === 0) return null;
      return mandatoryTarget("ASH_158", player, allUnits158.map(u => u.playId));
    }
    case "IC27_190": // reprint of JTL_248
    case "IC27_100": // reprint of JTL_135
    case "JTL_135": // Special Forces TIE Fighter — automatic; see resolveWhenPlayedTrigger.
    case "JTL_158": // Crackshot V-Wing — automatic; see resolveWhenPlayedTrigger.
    case "JTL_248": // Dilapidated Ski Speeder — automatic; see resolveWhenPlayedTrigger (this runs
                    // twice for units, so self-damage here would double-apply).
      return null;
    case "ASH_147": { // The Cyborg Mech — deal 2 damage to an undamaged ground unit, or 5 to a
                      // damaged ground unit. (Amount is decided by the chosen target's state.)
      const groundUnits147 = AllGroundUnits();
      if (groundUnits147.length === 0) return null;
      return mandatoryTarget("ASH_147", player, groundUnits147.map(u => u.playId));
    }
    case "ASH_188": { // Galvanized Leap — "Ready a unit that was damaged this phase."
      const damaged188 = (game.currentGameState.roundState.unitsDamagedThisPhase ?? [])
        .filter(pid => AllUnits().some(u => u.playId === pid));
      if (damaged188.length === 0) return null;
      return mandatoryTarget("ASH_188", player, damaged188);
    }
    case "JTL_242": // Shuttle ST-149 — When Played/When Defeated: may take control of a token upgrade and attach it to a different eligible unit.
      return buildTakeControlOfUpgrade("JTL_242", player,
        upg => IsTokenUpgrade(upg.cardId),
        "Take control of a token upgrade and attach it to a different eligible unit?", null);
    case "SOR_042": // Search Your Feelings — Search your deck for a card and draw it. (Then, shuffle your deck.)
      return searchDeck(cardId, player, -1, "draw", { maxChoices: 1, dontReveal: true });
    case "SOR_119": { // Reinforcement Walker — look at top card, draw it (Yes) or discard + heal 3 (No).
      const gs119 = game.currentGameState;
      const deck119 = player === 1 ? gs119.player1.deck : gs119.player2.deck;
      if (deck119.length === 0) return null;
      const topCard = deck119[deck119.length - 1];
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: `Draw ${CardTitle(topCard.cardId)}? Or discard it and heal 3 from your base.`,
        yesLabel: "Draw",
        noLabel: "Discard + Heal 3",
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_084": // Grand Moff Tarkin — Search top 5 for up to 2 Imperial cards, reveal and draw.
      return searchDeck(cardId, player, 5, "draw", { filter: { trait: "Imperial" }, maxChoices: 2 });
    case "SOR_091": { // The Emperor's Legion — Return each unit defeated this phase from discard to hand.
      const gs091 = game.currentGameState;
      const pState091 = player === 1 ? gs091.player1 : gs091.player2;
      const defeatedPlayIds = new Set(
        gs091.roundState.cardsLeftPlayThisPhase
          .filter(c => c.fromPlayer === player && (c.reason === "defeated" || c.reason === "token-defeated"))
          .map(c => c.playId)
      );
      const toReturn = pState091.discard.filter(d => defeatedPlayIds.has(d.playId) && CardType(d.cardId) === "Unit");
      for (const card of toReturn) {
        pState091.hand.push({ cardId: card.cardId });
        const idx = pState091.discard.findIndex(d => d.playId === card.playId);
        if (idx >= 0) pState091.discard.splice(idx, 1);
        game.gameLog.push(`${CardTitle(cardId)}: returned ${CardTitle(card.cardId)} to hand.`);
      }
      return null;
    }
    case "SOR_096": // Mon Mothma — Search top 5 for a Rebel card, reveal and draw.
      return searchDeck(cardId, player, 5, "draw", { filter: { trait: "Rebel" }, maxChoices: 1 });
    case "SOR_055": { // The Force Is With Me — Choose a friendly unit; give 2 XP; if Force unit in play, give Shield; may attack.
      const friendlies055 = GetUnitsForPlayer(player).map(u => u.playId);
      if (friendlies055.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: friendlies055,
        continuation: null,
      };
    }
    case "SOR_041": // Power of the Dark Side — opponent chooses any unit they control to defeat (leaders included).
      return chooseAndDefeatUnit(cardId, player, true);
    case "SOR_040": // Avenger When Played — opponent chooses a non-leader unit they control to defeat.
      return chooseAndDefeatUnit(cardId, player, false);
    case "SOR_052": // Redemption — Heal up to 8 total damage from any units/bases; deal that much to self.
      if (!playId) return null;
      return {
        type: "spread-heal",
        cardId,
        player,
        maxHeal: 8,
        eligiblePlayIds: allUnitsAndBasesPlayIds(),
        afterHeal: { type: "deal-healed-to-self", targetPlayId: playId },
        continuation: null,
      } satisfies SpreadHealPending;
    case "LOF_037": { // Darth Vader — "When Played: Give a Shield token to a friendly unit and to an
                      // enemy unit." Two mandatory steps: friendly first, then enemy.
      const friendly037 = GetUnitsForPlayer(player);
      const enemy037 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (friendly037.length === 0 || enemy037.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "LOF_037",
        player,
        fromPlayIds: friendly037.map(u => u.playId),
        continuation: {
          type: "ability-target",
          cardId: "LOF_037",
          player,
          fromPlayIds: enemy037.map(u => u.playId),
          continuation: null,
        },
      };
    }
    case "SHD_080": { // Salacious Crumb — "When Played: Heal 1 damage from your base."
                      // (His Action lives in resolveActionAbility.)
      const game080 = GetGame();
      if (game080) HealBaseForPlayer(game080.currentGameState, player, 1, game080.gameLog, "SHD_080");
      return null;
    }
    case "SHD_064": // Survivors' Gauntlet — "When Played/On Attack: You may attach an upgrade on a
                    // unit to another eligible unit controlled by the same player."
      return buildMoveUpgradeSameController(cardId, player, null);
    case "SHD_067": { // Fenn Rau — "When Played: You may play an upgrade from your hand. It costs
                      // 2 resources less." (His attach reaction lives in dispatch-listener.ts.)
      const hasUpgrade067 = GetHand(player).some(c => CardType(c.cardId) === "Upgrade");
      if (!hasUpgrade067) return null;
      return {
        type: "ability-option",
        cardId: "SHD_067",
        player,
        helperText: "Play an upgrade from your hand for 2 resources less?",
        yesLabel: "Play upgrade",
        noLabel: "Skip",
        onYes: {
          type: "play-from-hand",
          cardId: "SHD_067",
          player,
          costReduction: 2,
        },
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "LOF_234": { // Darth Malak — "When Played: If you control a Sith leader unit, you may
                      // ready this unit." A leader still in the leader zone is not a leader UNIT.
      const hasSithLeader = GetUnitsForPlayer(player).some(u =>
        Unit.FromInterface(u).IsLeader() && TraitContains(u.cardId, "Sith", player, u.playId));
      if (!hasSithLeader) return null;
      return {
        type: "ability-option",
        cardId: "LOF_234",
        player,
        sourcePlayId: playId,
        helperText: `Ready ${CardTitle("LOF_234")}?`,
        yesLabel: "Ready",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SHD_139": { // Krrsantan — "When Played: If an enemy unit has a Bounty, you may ready
                      // this unit." (His On Attack lives in on-attack.ts.)
      const enemyHasBounty139 = GetUnitsForPlayer(GetOtherPlayer(player)).some(u => u.HasBounty());
      if (!enemyHasBounty139) return null;
      return {
        type: "ability-option",
        cardId: "SHD_139",
        player,
        sourcePlayId: playId,
        helperText: `Ready ${CardTitle("SHD_139")}?`,
        yesLabel: "Ready",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SHD_091": { // Jabba's Rancor — "When Played/On Attack: Deal 3 damage to ANOTHER friendly
                      // ground unit and 3 damage to an enemy ground unit." (On Attack in on-attack.ts.)
      return jabbasRancorDamage(player, playId, null);
    }
    case "IC27_017": // reprint of SOR_033
    case "SOR_033": //Death Trooper "Deal 2 damage to a friendly ground unit and 2 damage to an enemy ground unit."
    case "SHD_030": // reprint of SOR_033
    case "SEC_030": {// reprint of SOR_033
      const friendlyGround = player === 1 ? game.currentGameState.player1.groundArena : game.currentGameState.player2.groundArena;
      const enemyGround = player === 1 ? game.currentGameState.player2.groundArena : game.currentGameState.player1.groundArena;
      if (friendlyGround.length === 0 || enemyGround.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: friendlyGround.map(u => u.playId),
        continuation: {
          type: "ability-target",
          cardId,
          player,
          fromPlayIds: enemyGround.map(u => u.playId),
          continuation: null,
        },
      };
    }
    case "SOR_227": // Snowtrooper Lieutenant — You may attack with a unit. If Imperial, gets +2/+0 for this attack.
    case "SHD_236": {
      const readyFriendly = GetUnitsForPlayer(player, true).map(u => u.playId);
      if (readyFriendly.length === 0) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Attack with a unit? Imperial units get +2/+0.",
        yesLabel: "Attack",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId,
          player,
          fromPlayIds: readyFriendly,
          continuation: null,
        },
        continuation: null,
      };
    }
    case "JTL_261": { // Attack Run — "Attack with 2 space units (one at a time)."
      const spacePlayIds261 = AllSpaceUnits()
        .filter(u => u.controller === player && u.ready)
        .map(u => u.playId);
      if (spacePlayIds261.length === 0) return null; // no ready friendly space unit — soft pass
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: spacePlayIds261,
        continuation: {
          type: "ability-target",
          cardId,
          player,
          fromPlayIds: spacePlayIds261,
          continuation: null,
        },
      };
    }
    case "SOR_103": { //Rebel Assault "Attack with a Rebel unit. It gets +1/+0 for this attack. Then, attack with another Rebel unit. It gets +1/+0 for this attack."
      const rebelPlayIds = GetUnitsForPlayer(player, true).filter((u) =>
        TraitContains(u.cardId, "Rebel", u.controller, u.playId)).map((u) => u.playId);
      if (rebelPlayIds.length === 0) return null;
      return {
        type: "ability-target",
        player: player,
        cardId,
        fromPlayIds: rebelPlayIds,
        continuation: {
          type: "ability-target",
          player: player,
          cardId,
          fromPlayIds: rebelPlayIds,
          continuation: null,
        }
      };
    }
    case "JTL_170": { // War Juggernaut — "When Played: Deal 1 damage to each of any number of units."
      const allUnits170 = AllUnits();
      if (allUnits170.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "JTL_170",
        player,
        fromPlayIds: allUnits170.map(u => u.playId),
        needsMultiple: true,
        maxTargets: allUnits170.length,
        continuation: null,
      };
    }
    case "JTL_140": { // IG-2000 — "When Played: Deal 1 damage to each of up to 3 units."
      const allUnits140 = AllUnits();
      if (allUnits140.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "JTL_140",
        player,
        fromPlayIds: allUnits140.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 3,
        continuation: null,
      };
    }
    case "LAW_101": { // Lawbringer — "When Played/On Attack: Choose an aspect. Give each enemy unit
                      // with that aspect –2/–2 for this phase." (The On Attack side is in on-attack.ts.)
      return {
        type: "ability-target",
        cardId: "LAW_101",
        player,
        fromPlayIds: [],
        fromChoices: LAWBRINGER_ASPECTS,
        continuation: null,
      };
    }
    case "SHD_129": {//Timely Intervention: Play a unit from your hand. Give it Ambush for this phase.
      const game129 = GetGame();
      if (!game129) throw new Error("Game not found in SHD_129 resolution.");
      const playerHand = player === 1 ? game129.currentGameState.player1.hand : game129.currentGameState.player2.hand;
      const handUnits = playerHand.filter(c => CardType(c.cardId) === "Unit");
      if (handUnits.length === 0) return null;
      return {
        type: "play-from-hand",
        cardId,
        player,
      };
    }
    case "LOF_220": {//Shien Flurry: Play a Force unit from your hand. It gains Ambush this phase; prevent 2 of the next damage to it.
      const game220 = GetGame();
      if (!game220) throw new Error("Game not found in LOF_220 resolution.");
      const hand220 = player === 1 ? game220.currentGameState.player1.hand : game220.currentGameState.player2.hand;
      const forceUnits = hand220.filter(c => CardType(c.cardId) === "Unit" && TraitContains(c.cardId, "Force", player));
      if (forceUnits.length === 0) return null;
      return {
        type: "play-from-hand",
        cardId,
        player,
      };
    }
    case "SOR_162": //Disabling Fang Fighter: You may defeat an upgrade.
    case "SHD_166": //reprint of SOR_162
      if (!playId && !player) return null;
      // "An upgrade" — on a unit or a base, minus those protected from enemy abilities.
      const allUpgradePlayIds162 = DefeatableUpgradePlayIds(player);
      if (allUpgradePlayIds162.length === 0) return null;
      return optionalTarget(cardId, player, allUpgradePlayIds162,
        "Defeat an upgrade?", { yesLabel: "Defeat", sourcePlayId: playId });
    case "LOF_155": // DRK-1 Probe Droid — "When Played: You may defeat a non-unique upgrade."
    case "IC27_129": { // reprint of LOF_155. Tokens are non-unique upgrades, so they qualify.
      const eligible155 = DefeatableUpgradePlayIds(player).filter(id => {
        const upgrade = FindUpgradeByPlayId(id);
        return !!upgrade && !CardIsUnique(upgrade.cardId);
      });
      if (eligible155.length === 0) return null;
      return optionalTarget(cardId, player, eligible155,
        "Defeat a non-unique upgrade?", { yesLabel: "Defeat", sourcePlayId: playId });
    }
    case "SOR_168": //Precision Fire "Attack with a unit. It gains Saboteur for this attack. If it's a Trooper, it also gets +2/+0 for this attack. (Ignore Sentinel and defeat the defender's Shields.)"
      return {
        type: "ability-target",
        player: player,
        cardId,
        fromPlayIds: GetUnitsForPlayer(player, true).map((u) => u.playId),
        continuation: null,
      }
    case "LAW_202": { // Commence the Festivities — "Attack with a unit. It gains Saboteur for this
                      // attack. If you control fewer resources than an opponent, it gets +2/+0 for
                      // this attack." Both riders are applied as the unit is sent in.
      const ready202 = GetUnitsForPlayer(player, true);
      if (ready202.length === 0) return null;
      return mandatoryTarget(cardId, player, ready202.map(u => u.playId));
    }
    case "IC27_176": // reprint of TWI_224
    case "TS26_83": // Take Aim — same rider as Breaking In (+2/+0 and Saboteur for this attack); cheaper per friendly leader unit
    case "TS26_84": // Fearless Attack — +1/+0 per unit the defending player controls
    case "TWI_224": //Breaking In "Attack with a unit. It gets +2/+0 and gains Saboteur for this attack. (Ignore Sentinel and defeat the defender's Shields.)"
      return {
        type: "ability-target",
        player: player,
        cardId,
        fromPlayIds: GetUnitsForPlayer(player, true).map((u) => u.playId),
        continuation: null,
      }
    case "ASH_115": { //The Student Guides the Master "Give a friendly unit +1/+0 for this phase for each other friendly unit with less power than it."
      const friendly115 = GetUnitsForPlayer(player).map(u => u.playId);
      if (friendly115.length === 0) return null;
      return mandatoryTarget(cardId, player, friendly115);
    }
    case "ASH_139": { //Hold Them Off "Choose a friendly unit. That unit deals damage equal to its power divided as you choose among any number of units in its arena."
      const friendly139 = GetUnitsForPlayer(player).map(u => u.playId);
      if (friendly139.length === 0) return null;
      return mandatoryTarget(cardId, player, friendly139);
    }
    case "ASH_137": //Wipe Them Out "Attack with a unit. For this attack, you may deal its excess damage to another unit in the same arena."
      return {
        type: "ability-target",
        player: player,
        cardId,
        fromPlayIds: GetUnitsForPlayer(player, true).map((u) => u.playId),
        continuation: null,
      }
    case "JTL_231": { // Punch It — "Attack with a Vehicle unit. It gets +2/+0 for this attack."
      const vehiclePlayIds = GetUnitsForPlayer(player, true)
        .filter(u => TraitContains(u.cardId, "Vehicle", u.controller, u.playId))
        .map(u => u.playId);
      if (vehiclePlayIds.length === 0) return null;
      return {
        type: "ability-target",
        player: player,
        cardId,
        fromPlayIds: vehiclePlayIds,
        continuation: null,
      };
    }
    case "TS26_58": { // Backed by the Pykes — "Give an Experience token to a friendly unit.
                       // You may deal damage to a unit equal to the number of Experience tokens on friendly units."
      const friendly058 = GetUnitsForPlayer(player);
      if (friendly058.length === 0) return null; // no friendly unit to receive the token — nothing to do
      // Step 1 (mandatory): choose the friendly unit to give an Experience token to.
      // Step 2 (optional damage) is built after the token lands, in applyAbilityEffect.
      return mandatoryTarget("TS26_58", player, friendly058.map(u => u.playId));
    }
    case "JTL_153": //Rebellious Hammerhead "When Played: You may deal damage to a unit equal to the number of cards in your hand."
      if (!playId && !player) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Deal damage to a unit equal to the number of cards in your hand?",
        yesLabel: "Deal Damage",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          player: player,
          cardId,
          sourcePlayId: playId!,
          fromPlayIds: AllUnits().map(u => u.playId),
          continuation: null,
        },
        continuation: null,
      };
    case "JTL_102": { // Resistance Blue Squadron — "When Played: You may deal damage to a unit equal
                      // to the number of friendly space units." Blue Squadron is already in play, so
                      // it counts itself. The count is read live at resolution (applyAbilityEffect).
      const allUnits102 = AllUnits();
      if (allUnits102.length === 0) return null; // nothing to damage
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Deal damage to a unit equal to the number of friendly space units?",
        yesLabel: "Deal Damage",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          player: player,
          cardId,
          sourcePlayId: playId,
          fromPlayIds: allUnits102.map(u => u.playId),
          continuation: null,
        },
        continuation: null,
      };
    }
    case "JTL_206": { // Fly Casual — "Ready a Vehicle unit. It can't attack bases for this phase."
      const vehicles206 = GetUnitsForPlayer(player).filter(u => TraitContains(u.cardId, "Vehicle", player, u.playId));
      if (vehicles206.length === 0) return null;
      return mandatoryTarget(cardId, player, vehicles206.map(u => u.playId));
    }
    case "LAW_045": { // Zeb Orellios — When Played: You may deal 3 damage to a ground unit (5 if you control a Command or Cunning unit).
      const groundUnits045 = AllGroundUnits();
      if (groundUnits045.length === 0) return null;
      const amount045 = (PlayerHasUnitWithAspectInPlay(player, "Command") || PlayerHasUnitWithAspectInPlay(player, "Cunning")) ? 5 : 3;
      return optionalTarget(cardId, player, groundUnits045.map(u => u.playId),
        `Deal ${amount045} damage to a ground unit?`);
    }
    case "IBH_020": // Luke Skywalker (Do You Read Me?) — "When Played: You may deal 3 damage to a
    case "IC27_082": { // ground unit." reprint of IBH_020. Either side's ground units qualify.
      const ground020 = AllGroundUnits();
      if (ground020.length === 0) return null;
      return optionalTarget(cardId, player, ground020.map(u => u.playId),
        "Deal 3 damage to a ground unit?", { yesLabel: "Deal 3", sourcePlayId: playId });
    }
    case "LAW_233": { // Galen Erso — "When Played: You may have an opponent take control of this unit."
      if (!playId) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        sourcePlayId: playId,
        helperText: "Have an opponent take control of Galen Erso?",
        yesLabel: "Give to Opponent",
        noLabel: "Keep",
        onYes: null,
        continuation: null,
      };
    }
    case "LAW_244": // Unmarked Credits — "Create a Credit token."
      CreateCreditToken(game.currentGameState, player, game.gameLog, cardId);
      return null;
    case "LAW_247": { // Backed by the Hutts — "Create a Credit token. You may deal damage to a unit equal to the number of friendly Credit tokens."
      CreateCreditToken(game.currentGameState, player, game.gameLog, cardId);
      const units247 = AllUnits();
      if (units247.length === 0) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Deal damage to a unit equal to the number of friendly Credit tokens?",
        yesLabel: "Deal Damage",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId,
          player,
          fromPlayIds: units247.map(u => u.playId),
          continuation: null,
        },
        continuation: null,
      };
    }
    case "SEC_195": { // Arrest (Event) — "Your base captures an enemy non-leader unit. At the start
                      // of the regroup phase, its owner rescues it." The rescue is handled by the
                      // regroup-start hook, which releases every base captive.
      const victims195 = GetUnitsForPlayer(GetOtherPlayer(player))
        .filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(Unit.FromInterface(u)));
      if (victims195.length === 0) return null;
      return mandatoryTarget(cardId, player, victims195.map(u => u.playId));
    }
    case "LAW_217": { // Hold For Questioning — "Exhaust an enemy unit. If you do, look at its
                      // controller's hand and discard a card from it that shares an aspect with
                      // that unit." An already-exhausted unit is a legal target; the "if you do"
                      // is what stops it there, so no ready-only filter here.
      const enemies217 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemies217.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies217.map(u => u.playId));
    }
    case "TWI_091": { // Republic Tactical Officer — "When Played: You may attack with a Republic
                      // unit. It gets +2/+0 for this attack." Note "a Republic unit", not
                      // "another": the Officer itself qualifies, since it enters play ready.
      const republic091 = GetUnitsForPlayer(player, true)
        .filter(u => TraitContains(u.cardId, "Republic", player, u.playId));
      if (republic091.length === 0) return null;
      return optionalTarget(cardId, player, republic091.map(u => u.playId),
        "Attack with a Republic unit? It gets +2/+0 for this attack.", { yesLabel: "Attack" });
    }
    case "SHD_101": { // Adelphi Patrol Wing — "When Played: You may attack with a unit. If you have
                      // the initiative, it gets +2/+0 for this attack." The initiative is read when
                      // the attack is chosen (applyAbilityEffect), not here — this runs twice for units.
      const attackers101 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers101.length === 0) return null;
      return optionalTarget(cardId, player, attackers101.map(u => u.playId),
        "Attack with a unit? If you have the initiative, it gets +2/+0 for this attack.", { yesLabel: "Attack" });
    }
    case "IBH_064": // Hoth Lieutenant — "When Played: You may attack with another unit. It gets +2/+0
    case "IBH_092": { // for this attack." Optional; the +2/+0 and the attack are applied in applyAbilityEffect.
      const readyOthers064 = GetUnitsForPlayer(player).filter(u => u.ready && u.playId !== playId);
      if (readyOthers064.length === 0) return null;
      return optionalTarget(cardId, player, readyOthers064.map(u => u.playId),
        "Attack with another unit? It gets +2/+0 for this attack.", { yesLabel: "Attack" });
    }
    case "HMW_042": { // Dooku (Corruption Must Be Eradicated) — "When Played: You may ready another
                      // unit. If you do, heal damage from a base equal to that unit's cost." Either
                      // side's unit; only an exhausted one that is allowed to ready can be "done".
      const gs042 = GetGame()?.currentGameState;
      if (!gs042) return null;
      const readyable042 = AllUnits()
        .filter(u => u.playId !== playId && !u.ready && CanUnitReady(gs042, u));
      if (readyable042.length === 0) return null;
      return optionalTarget(cardId, player, readyable042.map(u => u.playId),
        "Ready another unit? If you do, heal damage from a base equal to its cost.",
        { yesLabel: "Ready", sourcePlayId: playId });
    }
    case "IC27_105": // reprint of IBH_068
    case "IBH_068": // General Veers — "When Played: If you control a Vigilance unit, deal 2 damage to an
    case "IBH_088": { // enemy base and heal 2 damage from your base." Mandatory + conditional, no target.
      const game068 = GetGame();
      if (!game068) return null;
      if (!PlayerHasUnitWithAspectInPlay(player, "Vigilance")) return null; // soft pass — no Vigilance unit
      const opponent068 = player === 1 ? 2 : 1;
      DealDamageToBase(game068.currentGameState, opponent068, 2, player);
      game068.gameLog.push(`${CardTitle(cardId)}: dealt 2 damage to player ${opponent068}'s base.`);
      HealBaseForPlayer(game068.currentGameState, player, 2, game068.gameLog, cardId);
      return null;
    }
    case "SHD_189": { // Slaver's Freighter — "When Played: You may ready another unit with power equal to
                      // or less than the number of upgrades on enemy units." Either side's unit.
      const gs189 = GetGame()?.currentGameState;
      if (!gs189) return null;
      const readyable189 = ReadyableUnitsWithPowerAtMost(gs189, UpgradesOnEnemyUnits(player), playId);
      if (readyable189.length === 0) return null;
      return optionalTarget(cardId, player, readyable189.map(u => u.playId),
        "Ready another unit with power equal to or less than the number of upgrades on enemy units?",
        { yesLabel: "Ready", sourcePlayId: playId });
    }
    case "HMW_068": { // Imperial Commandos — "When Played: You may defeat a non-leader unit with 4 or
                      // less power." Either side; the Commandos (4 power) can pick themselves.
      const eligible068 = DefeatableNonLeadersWithPowerAtMost(player, 4);
      if (eligible068.length === 0) return null;
      return optionalTarget(cardId, player, eligible068.map(u => u.playId),
        "Defeat a non-leader unit with 4 or less power?", { yesLabel: "Defeat" });
    }
    case "IC27_025": // reprint of IBH_099
    case "IBH_099": { // Blizzard One — "When Played: You may defeat a non-leader ground unit with 3 or
                      // less remaining HP."
      const targets099 = AllGroundUnits().filter(u => {
        const unit = Unit.FromInterface(u);
        return !unit.IsLeader() && unit.CurrentHP() <= 3;
      });
      if (targets099.length === 0) return null;
      return optionalTarget("IBH_099", player, targets099.map(u => u.playId),
        "Defeat a non-leader ground unit with 3 or less remaining HP?", { yesLabel: "Defeat" });
    }
    case "SEC_034": { // Cad Bane — "When Played: You may defeat a unit with 2 or less remaining HP."
      const eligible034 = AllUnits().filter(u => Unit.FromInterface(u).CurrentHP() <= 2);
      if (eligible034.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible034.map(u => u.playId));
    }
    case "SHD_054": { // Midnight Repairs — Heal up to 8 total damage from any number of units. (No rebound, no bases.)
      const allUnits054 = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)].map(u => u.playId);
      return {
        type: "spread-heal",
        cardId,
        player,
        maxHeal: 8,
        eligiblePlayIds: allUnits054,
        continuation: null,
      } satisfies SpreadHealPending;
    }
    case "HMW_121": //Hijacked AT-ST — auto effect, see resolveWhenPlayedTrigger.
      return null;
    case "IC27_016": // reprint of TWI_031
    case "TWI_031": { // Rune Haako — "When Played: If a friendly unit was defeated this phase, you
                      // may give a unit -1/-1 for this phase." Any unit is a legal target.
      if (!UnitWasDefeatedThisPhase(player)) return null;
      const targets031 = AllUnits();
      if (targets031.length === 0) return null;
      return optionalTarget("TWI_031", player, targets031.map(u => u.playId),
        "Give a unit –1/–1 for this phase?", { yesLabel: "Give –1/–1" });
    }
    case "TWI_048": // Obi-Wan's Aethersprite — the When Played half of its shared ability.
      return buildAethersprite(player, playId ?? "", null);
    case "SHD_198": { // Omega — "When Played: Search the top 5 cards of your deck for a CLONE card,
                      // reveal it, and draw it." A Clone CARD, so units and non-units alike.
      return searchDeck("SHD_198", player, 5, "draw", { filter: { trait: "Clone" } });
    }
    case "ASH_161": { // Zeb Orrelios — "When Played: Give 3 Advantage tokens to ANOTHER unit."
                      // Any other unit, either side.
      const others161 = AllUnits().filter(u => u.playId !== playId);
      if (others161.length === 0) return null;
      return mandatoryTarget("ASH_161", player, others161.map(u => u.playId));
    }
    case "ASH_127": // The Twins — the When Played half of its shared Sentinel grant.
      return buildTwinsSentinel(player, playId ?? "");
    case "IC27_024": // Grand Admiral Thrawn — the When Played third of his Experience + Sentinel.
      return buildThrawnExperience(player, playId, null);
    case "IC27_079": { // Qui-Gon Jinn — "When Played: Give another friendly unit +2/+2 for this
                       // phase." Mandatory; "another" excludes Qui-Gon.
      const others079 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others079.length === 0) return null;
      return mandatoryTarget("IC27_079", player, others079.map(u => u.playId));
    }
    case "IC27_166": { // I've Got A Bad Feeling — "Return a non-leader unit to its owner's hand. Give
                       // a Shield token to a friendly unit." The Shield step is built after the
                       // return (the returned unit can't take it); with nothing to return, it is
                       // the only step.
      const nonLeaders166 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (nonLeaders166.length === 0) return buildBadFeelingShield(player, null);
      return mandatoryTarget("IC27_166", player, nonLeaders166.map(u => u.playId));
    }
    case "ASH_136": { // Display of Strength — "Give a unit +3/+3 for this phase." Any unit.
      const targets136 = AllUnits();
      if (targets136.length === 0) return null;
      return mandatoryTarget("ASH_136", player, targets136.map(u => u.playId));
    }
    case "ASH_081": { // Nebulon-C Frigate — "When Played: You MAY heal 3 damage from a unit or
                      // base." Either player's unit, and either base.
      const targets081 = [...AllUnits().map(u => u.playId), "player1.base", "player2.base"];
      return {
        type: "ability-option",
        cardId: "ASH_081",
        player,
        helperText: "Heal 3 damage from a unit or base?",
        yesLabel: "Heal 3",
        noLabel: "Skip",
        onYes: mandatoryTarget("ASH_081", player, targets081),
        continuation: null,
      };
    }
    case "ASH_044": { // Barriss Offee — "Heal UP TO 2 damage from a unit. Give an Advantage token
                      // to it for each damage healed THIS WAY." The token count is what was really
                      // healed, so a unit on 1 damage yields one token, not two.
      const targets044 = AllUnits();
      if (targets044.length === 0) return null;
      return mandatoryTarget("ASH_044", player, targets044.map(u => u.playId));
    }
    case "TWI_103": { // Pyrrhic Assault — "For this phase, each friendly unit gains: 'When
                      // Defeated: Deal 2 damage to an enemy unit.'" One phase-long marker on the
                      // PLAYER, so units played later this phase are covered too.
      game.currentGameState.currentEffects.push({
        cardId: "TWI_103",
        duration: "Phase",
        affectedPlayer: player,
      });
      game.gameLog.push(`${CardTitle("TWI_103")}: your units gain "When Defeated: Deal 2 damage to an enemy unit" this phase.`);
      return null;
    }
    case "TWI_110": { // Huyang — "When Played: Choose ANOTHER friendly unit. While this unit is in
                      // play, the chosen unit gets +2/+2."
      const others110 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others110.length === 0) return null;
      return mandatoryTarget("TWI_110", player, others110.map(u => u.playId));
    }
    case "TWI_139": { // Corner the Prey — "Attack with a unit." Only a unit that can actually
                      // attack is offered; the damage-scaled buff is applied once the defender is
                      // known, inside the attack itself.
      const attackers139 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers139.length === 0) return null;
      return mandatoryTarget("TWI_139", player, attackers139.map(u => u.playId));
    }
    case "SHD_208": { // Final Showdown — "Ready each unit you control. At the start of the regroup
                      // phase, you lose the game." Both halves are automatic.
      for (const u of GetUnitsForPlayer(player)) {
        const unit208 = GetUnitByPlayId(game.currentGameState, u.playId);
        if (unit208) ReadyUnit(game.currentGameState, unit208);
      }
      game.currentGameState.currentEffects.push({
        cardId: "SHD_208_lose",
        duration: "Permanent",
        affectedPlayer: player,
      });
      game.gameLog.push(`${CardTitle("SHD_208")}: readied each unit; player ${player} loses at the start of the regroup phase.`);
      return null;
    }
    case "IC27_125": // reprint of TWI_153
    case "TWI_153": { // Bold Resistance — "Choose UP TO 3 units that share the same Trait. Each of
                      // those units gets +2/+0 for this phase." The shared-trait rule is validated
                      // at resolution, where the whole selection is known.
      const targets153 = AllUnits();
      if (targets153.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "TWI_153",
        player,
        fromPlayIds: targets153.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 3,
        continuation: null,
      };
    }
    case "TWI_156": { // Unlimited Power — "Deal 4 damage to a unit, 3 to a second, 2 to a third and
                      // 1 to a fourth." Picked one at a time; each amount fizzles if no unit is
                      // left to take it.
      const targets156 = AllUnits();
      if (targets156.length === 0) return null;
      return mandatoryTarget("TWI_156_4", player, targets156.map(u => u.playId));
    }
    case "JTL_173": { // Fight Fire With Fire — "Choose a friendly unit and an enemy unit in the same
                      // arena. If you do, deal 3 damage to each of them." Only a friendly unit whose
                      // arena holds an enemy can start a legal pair.
      const gs173 = game.currentGameState;
      const enemies173 = GetUnitsForPlayer(GetOtherPlayer(player));
      const friendly173 = GetUnitsForPlayer(player).filter(u => {
        const arena = UnitArenaOf(gs173, u.playId);
        return enemies173.some(e => UnitArenaOf(gs173, e.playId) === arena);
      });
      if (friendly173.length === 0) return null;
      return mandatoryTarget("JTL_173_friendly", player, friendly173.map(u => u.playId));
    }
    case "TWI_176": { // Caught in the Crossfire — "Choose 2 ENEMY units in the SAME arena. Each of
                      // those units deals damage equal to its power to the other." Only an arena
                      // holding 2+ enemy units can supply a legal pair, so the first pick is
                      // filtered to those arenas rather than to every enemy unit.
      const enemy176 = GetUnitsForPlayer(GetOtherPlayer(player));
      const gs176 = GetGame()?.currentGameState;
      const arenaOf176 = (id: string) => (gs176 ? UnitArenaOf(gs176, id) : null);
      const eligible176 = enemy176.filter(u => {
        const arena = arenaOf176(u.playId);
        return enemy176.filter(o => arenaOf176(o.playId) === arena).length >= 2;
      });
      if (eligible176.length < 2) return null;
      return mandatoryTarget("TWI_176_first", player, eligible176.map(u => u.playId));
    }
    case "SHD_206": { // Spare the Target — "Return an ENEMY non-leader unit to its owner's hand.
                      // Collect that unit's Bounties." Enemy units only, both arenas.
      const enemies206 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u));
      if (enemies206.length === 0) return null;
      return mandatoryTarget("SHD_206", player, enemies206.map(u => u.playId));
    }
    case "SHD_207": { // A New Adventure — "Return a non-leader unit that costs 6 or less to its
                      // owner's hand. Then, ITS OWNER may play it for free." Either side's units.
      const targets207 = AllUnits().filter(
        u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 6,
      );
      if (targets207.length === 0) return null;
      return mandatoryTarget("SHD_207", player, targets207.map(u => u.playId));
    }
    case "SHD_159": { // The Chaos of War — "Deal damage to each player's base equal to the number
                      // of cards in that player's hand." Hand sizes are read HERE, after this event
                      // has already left its caster's hand, so the caster does not count it.
      for (const p159 of [1, 2] as const) {
        const cards159 = GetHand(p159).length;
        if (cards159 > 0) {
          DealDamageToBase(game.currentGameState, p159, cards159, player);
          game.gameLog.push(`${CardTitle("SHD_159")}: dealt ${cards159} damage to player ${p159}'s base.`);
        }
      }
      return null;
    }
    case "IC27_030": // reprint of TWI_041
    case "TWI_041": { // Lethal Crackdown — "Defeat a non-leader unit. Deal damage to YOUR base
                      // equal to that unit's power." Either player's non-leader unit is a target;
                      // the base damage always lands on the caster.
      const targets041 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (targets041.length === 0) return null;
      return mandatoryTarget("TWI_041", player, targets041.map(u => u.playId));
    }
    case "SHD_233": { // Evacuate — "Return each non-leader unit to its owner's hand." Both sides,
                      // both arenas; deployed leaders stay put. playIds are collected before any
                      // bounce so the list cannot shift underneath the loop.
      // The bounce itself runs in completePlayCard, which owns the leave-play cleanup (captives,
      // stolen resources, upgrades) that a hand-rolled splice here would skip.
      return null;
    }
    case "TWI_140": { // Self-Destruct — "Defeat a friendly unit. If you do, deal 4 damage to a
                      // unit." The defeat is a prerequisite: with no friendly unit the whole card
                      // does nothing, so it is not offered at all.
      const friendly140 = GetUnitsForPlayer(player);
      if (friendly140.length === 0) return null;
      return mandatoryTarget("TWI_140", player, friendly140.map(u => u.playId));
    }
    case "TWI_073": { // Grievous Reassembly — "Heal 3 damage from a unit. Create a Battle Droid
                      // token." The token is unconditional, so it is created here and the heal is
                      // only offered when there is something to heal.
      CreateBattleDroid(game.currentGameState, player, game.gameLog, "TWI_073");
      const damaged073 = AllUnits().filter(u => u.damage > 0);
      if (damaged073.length === 0) return null;
      return mandatoryTarget("TWI_073", player, damaged073.map(u => u.playId));
    }
    case "TWI_076": { // Death by Droids — "Defeat a unit that costs 3 or less. Create 2 Battle
                      // Droid tokens." The eligible list is taken BEFORE the droids exist, so the
                      // new (cost 0) tokens can't be picked; they're created after the defeat.
                      // With nothing to defeat, the droids still arrive.
      const eligible076 = AllUnits().filter(u =>
        (CardCost(u.cardId) ?? 0) <= 3
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      if (eligible076.length === 0) {
        CreateBattleDroid(game.currentGameState, player, game.gameLog, "TWI_076");
        CreateBattleDroid(game.currentGameState, player, game.gameLog, "TWI_076");
        return null;
      }
      return mandatoryTarget(cardId, player, eligible076.map(u => u.playId));
    }
    case "TWI_171": { // Grenade Strike — "Deal 2 damage to a unit." The optional second hit is
                      // built once the first target is known (it must share that unit's arena).
      const targets171 = AllUnits();
      if (targets171.length === 0) return null;
      return mandatoryTarget(cardId, player, targets171.map(u => u.playId));
    }
    case "TWI_174": { // Open Fire (TWI printing) — Deal 4 damage to a unit.
      const all174 = AllUnits();
      if (all174.length === 0) return null;
      return mandatoryTarget(cardId, player, all174.map(u => u.playId));
    }
    case "TWI_075": { // Disruptive Burst (Event) — "Give each enemy unit -1/-1 for this phase."
      const enemies075 = GetUnitsForPlayer(GetOtherPlayer(player));
      for (const u of enemies075) {
        GiveStatModForPhase("TWI_075", Unit.FromInterface(u), -1, game.gameLog);
      }
      return null;
    }
    case "TWI_126": { // Encouraging Leadership (Event) — "Give each friendly unit +1/+1 for this
                      // phase." Both arenas; the event itself is not a unit, so nothing to exclude.
      for (const u of GetUnitsForPlayer(player)) {
        GiveStatModForPhase("TWI_126", Unit.FromInterface(u), 1, game.gameLog);
      }
      return null;
    }
    case "TWI_173": { // Blood Sport (Event) — "Deal 2 damage to each ground unit."
      // Both sides' ground arenas, the caster's own units included. playIds are collected before
      // any damage lands so this resolves as one simultaneous hit rather than a moving target.
      const ground173 = [
        ...game.currentGameState.player1.groundArena,
        ...game.currentGameState.player2.groundArena,
      ].map(u => u.playId);
      for (const playId of ground173) {
        DealDamageToUnit(game.currentGameState, "TWI_173", playId, 2, game.gameLog);
      }
      if (ground173.length > 0) {
        game.gameLog.push(`${CardTitle("TWI_173")}: dealt 2 damage to each ground unit.`);
      }
      return null;
    }
    case "SHD_160": //Reckless Gunslinger "When Played: Deal 1 damage to each base."
      return null;
    case "TWI_237": { // Droid Deployment — "Create 2 Battle Droid tokens."
      const gs237 = game.currentGameState;
      CreateBattleDroid(gs237, player, game.gameLog, cardId);
      CreateBattleDroid(gs237, player, game.gameLog, cardId);
      return null;
    }
    case "TWI_251": { // Drop In — "Create 2 Clone Trooper tokens."
      const gs251 = game.currentGameState;
      CreateCloneTrooper(gs251, player, game.gameLog, cardId);
      CreateCloneTrooper(gs251, player, game.gameLog, cardId);
      return null;
    }
    case "JTL_254": { // Dedicated Wingmen — "Create 2 X-Wing tokens."
      const gs254 = game.currentGameState;
      CreateXWing(gs254, player, game.gameLog, cardId);
      CreateXWing(gs254, player, game.gameLog, cardId);
      return null;
    }
    case "ASH_140": { // Stronger Together — "Create 2 Mandalorian tokens."
      const gs140 = game.currentGameState;
      CreateMandalorianToken(gs140, player, game.gameLog, cardId);
      CreateMandalorianToken(gs140, player, game.gameLog, cardId);
      return null;
    }
    case "ASH_226": { // Qi'ra (Master of Teräs Käsi) — "When Played: You may discard a card from
                      // your hand. If you do, deal 3 damage to a unit."
      const hand226 = GetPlayer(game.currentGameState, player).hand;
      const units226 = AllUnits();
      if (hand226.length === 0 || units226.length === 0) return null;
      // Discard first, then choose the damage target — the discard is what pays for the damage.
      const damage226: AbilityTargetPending = {
        type: "ability-target",
        cardId: "ASH_226",
        player,
        fromPlayIds: units226.map(u => u.playId),
        continuation: null,
      };
      return {
        type: "ability-option",
        cardId: "ASH_226",
        player,
        sourcePlayId: playId,
        helperText: "Discard a card from your hand to deal 3 damage to a unit?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: {
          type: "discard-from-hand",
          targetPlayer: player,
          count: 1,
          continuation: damage226,
        },
        continuation: null,
      };
    }
    case "ASH_238": { // Attendant Navigator — "When Played: You may give 2 Advantage tokens to a
                      // space unit." Any space unit, friendly or enemy.
      const spaceUnits238 = AllSpaceUnits();
      if (spaceUnits238.length === 0) return null;
      return optionalTarget("ASH_238", player, spaceUnits238.map(u => u.playId),
        "Give 2 Advantage tokens to a space unit?", { yesLabel: "Give 2", sourcePlayId: playId });
    }
    case "ASH_259": { // LEP Ratcatcher — "When Played: You may deal 1 damage to a ground unit."
      const groundUnits259 = AllGroundUnits();
      if (groundUnits259.length === 0) return null;
      return optionalTarget("ASH_259", player, groundUnits259.map(u => u.playId),
        "Deal 1 damage to a ground unit?", { yesLabel: "Deal 1", sourcePlayId: playId });
    }
    case "LOF_259": { // Ravening Gundark — "When Played: Deal 1 damage to a ground unit." ASH_259's
                      // effect without the "may": straight to the target, itself included.
      const groundUnits259m = AllGroundUnits();
      if (groundUnits259m.length === 0) return null;
      return mandatoryTarget("LOF_259", player, groundUnits259m.map(u => u.playId));
    }
    case "IC27_118": // reprint of LOF_145
    case "LOF_145": { // Jedi Knight — "When Played: If you have the initiative, deal 2 damage to an enemy
                      // ground unit." Mandatory once the condition holds; no enemy ground unit = no prompt.
      const gs145 = game.currentGameState;
      if (gs145.initiativePlayer !== player) return null;
      const enemyGround145 = GetUnitsForPlayer(GetOtherPlayer(player))
        .filter(u => UnitArenaOf(gs145, u.playId) === "Ground");
      if (enemyGround145.length === 0) return null;
      return mandatoryTarget(cardId, player, enemyGround145.map(u => u.playId));
    }
    case "IC27_044": // reprint of TWI_052
    case "TWI_052": { // Hello There — "Choose a unit that entered play this phase. It gets –4/–4 for this
                      // phase." Either player's unit counts (tokens and leaders included), so the
                      // source card's own unit is eligible if it entered this phase.
      const entered052 = UnitsThatEnteredPlayThisPhase();
      if (entered052.length === 0) return null;
      return mandatoryTarget(cardId, player, entered052.map(u => u.playId));
    }
    case "ASH_197": { // Executor — "When Played: Give an Advantage token to each other friendly unit."
      const gs197 = game.currentGameState;
      const friendly197 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      for (const u of friendly197) {
        GiveAdvantageTokens(gs197, u, 1, game.gameLog, player, cardId);
      }
      return null;
    }
    case "ASH_176": { // Imposing Scout Walker — "When Played: You may deal 3 damage to a ground
                      // unit. If it's defeated this way, give 3 Advantage tokens to this unit."
      const groundUnits176 = AllGroundUnits();
      if (groundUnits176.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "ASH_176",
        player,
        sourcePlayId: playId,
        helperText: "Deal 3 damage to a ground unit?",
        yesLabel: "Deal 3",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "ASH_176",
          player,
          sourcePlayId: playId,
          fromPlayIds: groundUnits176.map(u => u.playId),
          continuation: null,
        } satisfies AbilityTargetPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "ASH_205": { // Inspiring Veteran — "When Played: Give an Advantage token to each of up
                      // to 3 exhausted units."
      const exhausted205 = AllUnits().filter(u => !u.ready);
      if (exhausted205.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "ASH_205",
        player,
        fromPlayIds: exhausted205.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 3,
        continuation: null,
      };
    }
    case "ASH_092": { // Foundling Rescue — "You may defeat a unit with 2 or less remaining HP.
                      // Create a Mandalorian token."
      const gs092 = game.currentGameState;
      const eligible092 = AllUnits().filter(u => Unit.FromInterface(u).CurrentHP() <= 2);
      CreateMandalorianToken(gs092, player, game.gameLog, cardId);
      if (eligible092.length === 0) return null;
      return optionalTarget(cardId, player, eligible092.map(u => u.playId),
        "Defeat a unit with 2 or less remaining HP?");
    }
    case "SEC_082": // Chancellor Palpatine — When Played: handled in when-played-trigger.ts
    case "SEC_083": // ISB Shuttle — When Played: handled in when-played-trigger.ts
      return null;
    case "SEC_092": { // I Am the Senate — "Create 5 Spy tokens."
      for (let i = 0; i < 5; i++) CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      return null;
    }
    case "LAW_058": { // Honor-Bound Partisan — "When Played: Deal 1 damage to a base." Mandatory,
                      // and "a base" is either one.
      return mandatoryTarget(cardId, player, ["player1.base", "player2.base"]);
    }
    case "HMW_035": { // Hunter, Everyone Get to Cover! — "When Played: Choose two. You may choose
                      // the same option more than once: • Give a Shield token to a unit. • Attack
                      // with a unit, even if it's exhausted. It can't attack bases for this attack."
                      //
                      // NOT the choose-aspect-effect shape used by SOR_155 and friends: those
                      // consume each mode as it is picked, and Hunter's explicitly survive being
                      // chosen. The count rides in `data.remaining` and the prompt rebuilds itself.
      return buildHunterChoice(player, 2, null);
    }
    case "HMW_036": { // Kelnacca, Solitary Master — "When Played: You may pay any number of
                      // resources. For every 3 resources paid this way, deal damage equal to this
                      // unit's power to an enemy unit."
                      //
                      // Nothing in the engine offers a free-form resource payment, and only
                      // multiples of 3 change anything here, so the offer is framed as how many
                      // hits to buy. Paying 4 rather than 3 is legal but strictly worse and gives
                      // an identical board, so it is not offered.
      const gs036 = game.currentGameState;
      const enemies036 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemies036.length === 0) return null; // nothing to point the damage at
      const maxHits036 = Math.floor(spendableFor(gs036, player) / 3);
      if (maxHits036 < 1) return null;
      const options036 = [{ id: "0", label: "Pay nothing" }];
      for (let hits = 1; hits <= maxHits036; hits++) {
        options036.push({ id: String(hits * 3), label: `Pay ${hits * 3} (${hits} hit${hits > 1 ? "s" : ""})` });
      }
      return {
        type: "choose-one",
        cardId: "HMW_036",
        player,
        options: options036,
        data: { sourcePlayId: playId ?? "" },
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "HMW_071": { // Ravage (Event) — "Distribute up to 3 Weakness tokens among any number of
                      // units." Either side's units are legal, and "up to" allows a partial spread.
      const allUnits071 = AllUnits();
      if (allUnits071.length === 0) return null;
      return {
        type: "spread-tokens",
        cardId,
        player,
        totalTokens: 3,
        optional: true,
        allowPartial: true,
        tokenKind: "weakness",
        eligiblePlayIds: allUnits071.map(u => u.playId),
        continuation: null,
      } satisfies SpreadTokensPending;
    }
    case "HMW_237": { // Easy Prey (Event) — "Create a Beast token. An opponent creates a Beast
                      // token. Give a Weakness token to it."
                      //
                      // No targets at all. "It" is the OPPONENT's new Beast, so you keep a clean
                      // 3/3 and they get a 2/2.
      const gs237 = game.currentGameState;
      CreateBeast(gs237, player, game.gameLog, cardId);
      const theirBeast237 = CreateBeast(gs237, GetOtherPlayer(player), game.gameLog, cardId);
      GiveWeaknessToken(gs237, theirBeast237, game.gameLog, player, cardId);
      return null;
    }
    case "IC27_159": // Princess Leia (Calculated Distraction) — When Played/On Attack
      return leiaCalculatedDistractionPick(player, null);
    case "IC27_123": { // Jyn Erso (Her Father's Revenge) — "Ready up to 3 units with combined cost 7 or
                       // less. They each gain Saboteur for this phase." Unqualified: either side. The
                       // budget is printed cost, so Jyn (8) is never a legal pick.
      const eligible123 = AllUnits().filter(u => (CardCost(u.cardId) ?? 0) <= 7);
      if (eligible123.length === 0) return null;
      return {
        type: "budget-select",
        cardId: "IC27_123",
        player,
        eligiblePlayIds: eligible123.map(u => u.playId),
        maxCount: 3,
        maxTotalCost: 7,
        continuation: null,
      } satisfies BudgetSelectPending;
    }
    case "IC27_165": { // Luke Skywalker (Overplaying His Hand) — "You may put an enemy non-leader unit
                       // on the bottom of its owner's deck. Its owner draws 2 cards."
      const enemies165 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u));
      if (enemies165.length === 0) return null;
      return optionalTarget(cardId, player, enemies165.map(u => u.playId),
        "Put an enemy non-leader unit on the bottom of its owner's deck? Its owner draws 2.",
        { yesLabel: "Put on bottom" });
    }
    case "IC27_167": { // Lando Calrissian (Check This Out) — "Return 3 friendly resources to their
                       // owners' hands. Then, you may resource up to 3 cards from your hand." The
                       // return is mandatory (all of them, with fewer than 3); the cards matter, so
                       // the player picks which. The resourcing pick follows on the new hand.
      const resources167 = GetPlayer(game.currentGameState, player).resources;
      const resourceStep167: DiscardFromHandPending = {
        type: "discard-from-hand", targetPlayer: player, count: 3, upTo: true, resourceInstead: cardId, continuation: null,
      };
      if (resources167.length === 0) return GetHand(player).length > 0 ? resourceStep167 : null;
      return {
        type: "give-xp-multiple",
        cardId,
        player,
        maxCount: Math.min(3, resources167.length),
        eligiblePlayIds: resources167.map(r => r.playId),
        continuation: resourceStep167,
      } satisfies GiveXpMultiplePending;
    }
    case "IC27_119": { // Sabine Wren (Liberator of Krownest) — "Discard 2 cards from a deck. You may deal
                       // damage to a unit equal to the difference in those cards' costs." Which deck
                       // is a choice (either player's); the discard and the damage offer follow.
      const gs119 = game.currentGameState;
      if (GetPlayer(gs119, player).deck.length + GetPlayer(gs119, GetOtherPlayer(player)).deck.length === 0) return null;
      return {
        type: "choose-one",
        cardId,
        player,
        options: [{ id: "self", label: "Your deck" }, { id: "opponent", label: "Opponent's deck" }],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "JTL_194": { // Heartless Tactics (Event) — "Exhaust a unit and give it –2/–0 for this phase. Then,
                      // if it has 0 power and isn't a leader, you may return it to its owner's hand."
                      // The conditional half is decided in the target handler, after the –2/–0 lands.
      const units194 = AllUnits();
      if (units194.length === 0) return null;
      return mandatoryTarget(cardId, player, units194.map(u => u.playId));
    }
    case "JTL_122": { // All Wings Report In (Event) — "Exhaust up to 2 friendly space units. For each unit
                      // exhausted this way, create an X-Wing token." Counted in the handler: a unit that
                      // was already exhausted is a legal pick but is not exhausted "this way".
      const space122 = AllSpaceUnits().filter(u => u.controller === player);
      if (space122.length === 0) return null;
      return {
        type: "budget-select",
        cardId,
        player,
        eligiblePlayIds: space122.map(u => u.playId),
        maxCount: 2,
        continuation: null,
      } satisfies BudgetSelectPending;
    }
    case "IC27_087": { // Issue a Command (Event) — "Reveal the top card of your deck. If it's a unit,
                       // draw it. Give an Experience token to a friendly unit. Resource this event."
                       // The last sentence is EVENTS_THAT_RESOURCE_THEMSELVES. The reveal is shown
                       // as a view (the opponent sees it too); the draw is applied now since the
                       // card on top is the one revealed.
      const gs087 = game.currentGameState;
      const friendly087 = GetUnitsForPlayer(player);
      const xp087 = friendly087.length > 0
        ? mandatoryTarget(cardId, player, friendly087.map(u => u.playId)) : null;
      const deck087 = GetPlayer(gs087, player).deck;
      if (deck087.length === 0) return xp087;
      const top087 = deck087[deck087.length - 1].cardId;
      if (CardType(top087) === "Unit") DrawCardForPlayer(gs087, game.gameLog, player);
      return {
        type: "view-cards",
        cardId,
        player,
        helperText: `Revealed ${CardTitle(top087)}${CardType(top087) === "Unit" ? " — it's a unit, so it is drawn." : "."}`,
        cards: [top087],
        viewedPlayer: player,
        continuation: xp087,
      } satisfies ViewCardsPending;
    }
    case "IC27_127": { // Act of Aggression (Event) — "Draw a card. You may deal 3 damage to a unit.
                       // Give a friendly unit +3/+0 and Overwhelm for this phase." The buff's pool is
                       // rebuilt after the damage (it may have defeated a friendly unit).
      DrawCardForPlayer(game.currentGameState, game.gameLog, player);
      const buff127 = buildActOfAggressionBuff(player);
      const units127 = AllUnits();
      if (units127.length === 0) return buff127;
      return optionalTarget(cardId, player, units127.map(u => u.playId), "Deal 3 damage to a unit?",
        { yesLabel: "Deal 3", continuation: buff127 });
    }
    case "IC27_168": { // Cunning Ploy (Event) — three independent clauses, in printed order: look at an
                       // opponent's hand and maybe discard from it (they draw if you do); exhaust an
                       // enemy unit; you may attack with a unit at +3/+0. A clause with nothing to
                       // act on is skipped and the rest still resolve.
      const opponent168 = GetOtherPlayer(player);
      const attackers168 = GetUnitsForPlayer(player).filter(u => CanUnitAttack(u));
      const attack168 = attackers168.length > 0
        ? optionalTarget(cardId, player, attackers168.map(u => u.playId), "Attack with a unit? It gets +3/+0 for this attack.", { yesLabel: "Attack" })
        : null;
      const enemies168 = GetUnitsForPlayer(opponent168);
      const exhaust168 = enemies168.length > 0
        ? mandatoryTarget("IC27_168_exhaust", player, enemies168.map(u => u.playId), attack168)
        : attack168;
      if (GetHand(opponent168).length === 0) return exhaust168;
      return {
        type: "peek-hand",
        peekingPlayer: player,
        targetPlayer: opponent168,
        mustDiscard: true,
        optionalDiscard: true,
        thenDrawForTarget: true,
        continuation: exhaust168,
      } satisfies PeekHandPending;
    }
    case "TWI_187": { // Cad Bane (Hostage Taker) — "captures up to 3 enemy non-leader units with a
                      // total of 8 or less remaining HP." Same budget-select as ASH_053, with a
                      // count cap as well. "Enemy" is by CONTROLLER, not owner.
      const enemies187 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(
        u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(u),
      );
      if (enemies187.length === 0) return null;
      return {
        type: "budget-select",
        cardId: "TWI_187",
        player,
        eligiblePlayIds: enemies187.map(u => u.playId),
        maxCount: 3,
        maxTotalRemainingHp: 8,
        continuation: null,
      } satisfies BudgetSelectPending;
    }
    case "ASH_053": { // Pre Vizsla — "Defeat any number of non-leader units with a total of 6 or
                      // less remaining HP. Create a Mandalorian token for each unit defeated."
                      // Unqualified: friendly units and Pre Vizsla himself are legal choices.
      const eligible053 = AllUnits().filter(
        u => !IsLeaderUnit(u) && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player),
      );
      if (eligible053.length === 0) return null;
      return {
        type: "budget-select",
        cardId: "ASH_053",
        player,
        eligiblePlayIds: eligible053.map(u => u.playId),
        maxTotalRemainingHp: 6,
        continuation: null,
      } satisfies BudgetSelectPending;
    }
    case "SHD_047": { // The Armorer — "Give a Shield token to each of up to 3 Mandalorian units."
                      // EACH of up to 3, so at most one Shield per unit across three distinct
                      // units — a multi-select, not a distribution. "Mandalorian units" is
                      // unqualified, and she is one herself.
      const mandos047 = AllUnits().filter(
        u => TraitContains(u.cardId, "Mandalorian", u.controller, u.playId),
      );
      if (mandos047.length === 0) return null;
      return {
        type: "give-xp-multiple",
        cardId: "SHD_047",
        player,
        maxCount: 3,
        eligiblePlayIds: mandos047.map(u => u.playId),
        continuation: null,
      } satisfies GiveXpMultiplePending;
    }
    case "SHD_209": { // Criminal Muscle — "You may return a non-unique upgrade to its owner's hand."
                      // Tokens are upgrades but have no card to return, so they are excluded with
                      // the unique ones.
      // Units only: it RETURNS rather than defeats, and a base upgrade has no return path yet.
      const eligible209 = DefeatableUpgradePlayIds(player, { unitsOnly: true }).filter(pid => {
        const upg = FindUpgradeByPlayId(pid);
        return !!upg && !CardIsUnique(upg.cardId) && !upg.cardId.includes("_T");
      });
      if (eligible209.length === 0) return null;
      return optionalTarget("SHD_209", player, eligible209,
        "Return a non-unique upgrade to its owner's hand?", { yesLabel: "Return" });
    }
    case "SHD_245": // Greef Karga — Search top 5 of deck for an UPGRADE, reveal it, and draw it.
      return searchDeck(cardId, player, 5, "draw", { filter: { type: "Upgrade" }, maxChoices: 1 });
    case "SHD_244": { // No Bargain (Event) — "Each opponent discards a card from their hand. Draw
                      // a card." The opponent chooses which card, so the prompt belongs to them;
                      // thenDrawForPlayer hands the draw back to the caster afterwards.
      const opponent244 = GetOtherPlayer(player);
      if (GetHand(opponent244).length === 0) {
        // Nothing to discard, but the draw is a separate sentence and still happens.
        DrawCardForPlayer(game.currentGameState, game.gameLog, player);
        return null;
      }
      return {
        type: "discard-from-hand",
        targetPlayer: opponent244,
        count: 1,
        thenDrawForPlayer: player,
        continuation: null,
      } satisfies DiscardFromHandPending;
    }
    case "SHD_262": { // Confiscate (Event) — "Defeat an upgrade." Unqualified: either side's, and a
                      // token counts. DefeatableUpgradePlayIds already excludes upgrades protected
                      // from enemy abilities.
      const upgrades262 = DefeatableUpgradePlayIds(player);
      if (upgrades262.length === 0) return null;
      return mandatoryTarget("SHD_262", player, upgrades262);
    }
    case "SHD_108": { // Enforced Loyalty (Event) — "Defeat a friendly unit. If you do, draw 2
                      // cards." The draw hangs off the defeat, so no friendly unit means no draw.
      const friendly108 = GetUnitsForPlayer(player);
      if (friendly108.length === 0) return null;
      return mandatoryTarget("SHD_108", player, friendly108.map(u => u.playId));
    }
    case "IC27_033": // reprint of SHD_040
    case "SHD_040": { // Clan Wren Rescuer — "Give an Experience token to a unit."
                      // Mandatory, unqualified, and NOT "another" — it may pick itself.
      const units040 = AllUnits();
      if (units040.length === 0) return null;
      return mandatoryTarget("SHD_040", player, units040.map(u => u.playId));
    }
    case "SHD_082": { // Outland TIE Vanguard — "You may give an Experience token to another unit
                      // that costs 3 or less."
      const targets082 = AllUnits()
        .filter(u => u.playId !== playId && (CardCost(u.cardId) ?? 0) <= 3);
      if (targets082.length === 0) return null;
      return optionalTarget("SHD_082", player, targets082.map(u => u.playId),
        "Give an Experience token to another unit costing 3 or less?", { yesLabel: "Give token" });
    }
    case "SHD_258": { // Mandalorian Warrior — "You may give an Experience token to another
                      // Mandalorian unit." Either side's Mandalorians qualify.
      const targets258 = AllUnits().filter(
        u => u.playId !== playId && TraitContains(u.cardId, "Mandalorian", u.controller, u.playId),
      );
      if (targets258.length === 0) return null;
      return optionalTarget("SHD_258", player, targets258.map(u => u.playId),
        "Give an Experience token to another Mandalorian unit?", { yesLabel: "Give token" });
    }
    case "TS26_59": // Brothers — up to 2 unique units; what protects them is applied as each is picked.
      return buildMultiAttack(cardId, player, 2);
    case "TWI_123": // reprint of SHD_128
    case "SHD_128": { // Outflank (Event) — "Attack with 2 units (one at a time)."
      return buildMultiAttack(cardId, player, 2);
    }
    case "HMW_151": { // Overgrowth (Event) — "If you control a Kashyyyk base, a friendly unit deals
                      // damage equal to its power to an enemy unit. Resource this card."
                      //
                      // Only the damage is conditional. "Resource this card" is a separate sentence
                      // and runs regardless, so it lives in completePlayCard rather than here —
                      // this branch returning null must NOT mean the card stays in the discard.
      const gs151 = game.currentGameState;
      if (!TraitContains(GetPlayer(gs151, player).base.cardId, "Kashyyyk", player)) return null;
      const friendly151 = GetUnitsForPlayer(player);
      const enemies151 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (friendly151.length === 0 || enemies151.length === 0) return null;
      return mandatoryTarget("HMW_151", player, friendly151.map(u => u.playId));
    }
    case "HMW_193": { // Nightfall (Event) — "Deal 1 damage to an enemy unit. If you control an Endor
                      // base, you may attack with a unit. It gets +2/+0 for this attack."
                      //
                      // Two independent halves: the damage is unconditional and mandatory, the
                      // attack is Endor-gated and optional. The attack offer rides as the damage
                      // step's continuation so it survives whichever half has no legal target.
      const gs193 = game.currentGameState;
      const enemies193 = GetUnitsForPlayer(GetOtherPlayer(player));
      const attackers193 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      const canAttack193 =
        TraitContains(GetPlayer(gs193, player).base.cardId, "Endor", player) && attackers193.length > 0;

      const attackStep193: PendingResolution | null = !canAttack193 ? null : {
        type: "ability-option",
        cardId: "HMW_193_atk",
        player,
        helperText: "Attack with a unit? It gets +2/+0 for this attack.",
        yesLabel: "Attack",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "HMW_193_atk",
          player,
          fromPlayIds: attackers193.map(u => u.playId),
          continuation: null,
        } satisfies AbilityTargetPending,
        continuation: null,
      } satisfies AbilityOptionPending;

      if (enemies193.length === 0) return attackStep193;
      return mandatoryTarget("HMW_193", player, enemies193.map(u => u.playId), attackStep193);
    }
    case "HMW_177": { // Adamant Ewoks — "When Played: If you control another Ewok unit or an Endor
                      // base, you may deal 1 damage to a base and 1 damage to an enemy unit."
                      //
                      // One combined "you may", then two targets in sequence. The enemy-unit step
                      // hangs off the BASE step's continuation, not the option's: on the option's
                      // own continuation a "No" would still run the unit half.
      const gs177 = game.currentGameState;
      const hasOtherEwok = PlayerHasUnitWithTraitInPlay(player, "Ewok", true, playId);
      const hasEndorBase = TraitContains(GetPlayer(gs177, player).base.cardId, "Endor", player);
      if (!hasOtherEwok && !hasEndorBase) return null;

      const enemies177 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      const unitStep177: PendingResolution | null = enemies177.length === 0 ? null : {
        type: "ability-target",
        cardId: "HMW_177_unit",
        player,
        fromPlayIds: enemies177.map(u => u.playId),
        continuation: null,
      };
      const baseStep177: PendingResolution = {
        type: "ability-target",
        cardId: "HMW_177",
        player,
        fromPlayIds: ["player1.base", "player2.base"],
        continuation: unitStep177,
      };
      return {
        type: "ability-option",
        cardId: "HMW_177_opt",
        player,
        helperText: "Deal 1 damage to a base and 1 damage to an enemy unit?",
        yesLabel: "Deal damage",
        noLabel: "Skip",
        onYes: baseStep177,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "IC27_110": // Supremacy — "When Played: Deal damage to a base equal to half its remaining HP,
                     // rounded down." Unqualified "a base": your own is legal. The amount is read
                     // off the chosen base when it resolves.
      return mandatoryTarget(cardId, player, ["player1.base", "player2.base"]);
    case "HMW_159": { // General Grievous, Scourge of Dathomir — "When Played: Deal 4 damage to a
                      // base." Same unqualified "a base" as LAW_058, so your own is a legal choice.
      return mandatoryTarget(cardId, player, ["player1.base", "player2.base"]);
    }
    case "IC27_194": // reprint of SOR_246
    case "SOR_246": { // You're My Only Hope — "Look at the top card of your deck. You may play it.
                      // It costs 5 resources less. If your base has 5 or less remaining HP, you may
                      // play it for free instead."
                      //
                      // "Look at" moves nothing, so declining leaves the card on top — which is why
                      // this does NOT go through the deck-search path (that one bottoms what you
                      // don't take). The card is only removed from the deck once it is played.
      const game246 = GetGame();
      if (!game246) return null;
      const gs246 = game246.currentGameState;
      const deck246 = GetPlayer(gs246, player).deck;
      if (deck246.length === 0) return null;
      const topCard246 = deck246[deck246.length - 1].cardId;
      const cost246 = onlyHopeCost(gs246, player, topCard246);
      // "You MAY play it" — but an unaffordable card is no choice at all, so it isn't offered.
      if (spendableFor(gs246, player) < cost246) {
        game246.gameLog.push(`${CardTitle(cardId)}: ${CardTitle(topCard246)} on top, but it cannot be afforded.`);
        return null;
      }
      return {
        type: "ability-option",
        cardId: "SOR_246_play",
        player,
        helperText: `Top card: ${CardTitle(topCard246)}. Play it for ${cost246}?`,
        yesLabel: cost246 === 0 ? "Play for free" : `Play for ${cost246}`,
        noLabel: "Leave it",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "IC27_046": { // Vigilant Defense (Event) — "Give a friendly unit +0/+3 and Sentinel for this
                       // phase. Heal 3 damage from a friendly unit or base. Defeat an enemy unit
                       // with 3 or less remaining HP." Three mandatory steps in printed order, each
                       // skipped when it has no target. The first two only touch friendly cards, so
                       // the enemy list for the third can be taken now.
      const enemies046 = GetUnitsForPlayer(GetOtherPlayer(player))
        .filter(u => UnitRemainingHp(u) <= 3 && !UnitImmuneToEnemyDefeat(u));
      const defeat046 = enemies046.length > 0
        ? mandatoryTarget("IC27_046_defeat", player, enemies046.map(u => u.playId))
        : null;
      const heal046 = buildVigilantDefenseHeal(player, defeat046);
      const friendly046 = GetUnitsForPlayer(player);
      return friendly046.length > 0
        ? mandatoryTarget("IC27_046_buff", player, friendly046.map(u => u.playId), heal046)
        : heal046;
    }
    case "IC27_077": { // Mon Mothma (Truth is an Abyss) — "When Played: You may attack with another
                       // unit, even if it's exhausted. For this attack, it gains Overwhelm and can't
                       // attack bases." Not ready-filtered; the attack itself is set up on the pick.
      const attackers077 = GetUnitsForPlayer(player).filter(u => u.playId !== playId && CanUnitAttack(u));
      if (attackers077.length === 0) return null;
      return optionalTarget(cardId, player, attackers077.map(u => u.playId),
        "Attack with another unit (even if exhausted) with Overwhelm? It can't attack bases.",
        { yesLabel: "Attack", sourcePlayId: playId });
    }
    case "IC27_042": // Obi-Wan Kenobi (I Sense a Trap) — "When Played: You may choose one: …"
      return buildObiWanChoice(player);
    case "IC27_066": { // Mother Talzin (The Time Has Come) — "When Played: You may play a Villainy
                       // unit that costs 4 or less from your discard pile for free. If it's not a
                       // Night or Undead unit, deal damage equal to its cost to this unit." Free, so
                       // every such unit is affordable; an empty pick declines.
      const eligible066 = GetPlayer(game.currentGameState, player).discard
        .filter(d => CardType(d.cardId) === "Unit"
          && CardAspects(d.cardId).includes("Villainy")
          && (CardCost(d.cardId) ?? 0) <= 4)
        .map(d => d.playId);
      if (eligible066.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId,
        player,
        maxCount: 1,
        eligiblePlayIds: eligible066,
        optional: true,
        sourcePlayId: playId,
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "IC27_039": { // Ahsoka Tano (Not on My Death Watch) — "When Played: You may defeat a unit
                       // that costs 3 or less." Either side; an enemy that can't be defeated by
                       // enemy abilities is left off.
      const eligible039 = AllUnits().filter(u =>
        (CardCost(u.cardId) ?? 0) <= 3
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      if (eligible039.length === 0) return null;
      return optionalTarget(cardId, player, eligible039.map(u => u.playId),
        "Defeat a unit that costs 3 or less?", { yesLabel: "Defeat", sourcePlayId: playId });
    }
    case "LOF_036": { // Old Daka — "When Played: You may defeat a friendly Night unit not named Old
                      // Daka. Then, you may play that unit from your discard pile for free."
                      // Excluded by TITLE, so every Old Daka printing is off the list, not just
                      // the copy being played.
      const ownTitle036 = CardTitle("LOF_036");
      const nightUnits036 = GetUnitsForPlayer(player).filter(u =>
        TraitContains(u.cardId, "Night", u.controller, u.playId) && CardTitle(u.cardId) !== ownTitle036);
      if (nightUnits036.length === 0) return null;
      return optionalTarget(cardId, player, nightUnits036.map(u => u.playId),
        "Defeat a friendly Night unit, then replay it from your discard pile for free?",
        { yesLabel: "Defeat", sourcePlayId: playId });
    }
    case "LOF_239": // Consumed by the Dark Side — "Give 2 Experience tokens to a unit, then deal 2
    case "IC27_184": { // damage to it." reprint of LOF_239. Any unit, either side. The tokens land
                       // first, so a unit on its last 2 HP survives at +2/+2.
      const units239 = AllUnits();
      if (units239.length === 0) return null;
      return mandatoryTarget(cardId, player, units239.map(u => u.playId));
    }
    case "LOF_133": { // Purge Trooper — "When Played: You may deal 2 damage to a Force unit."
                      // The FORCE trait, not the aspect, and either side's units qualify.
      const forceUnits133 = AllUnits()
        .filter(u => TraitContains(u.cardId, "Force", u.controller, u.playId));
      if (forceUnits133.length === 0) return null;
      return optionalTarget(cardId, player, forceUnits133.map(u => u.playId),
        "Deal 2 damage to a Force unit?", { yesLabel: "Deal 2", sourcePlayId: playId });
    }
    case "TWI_246": // Tranquility — "When Played: You may return a Republic unit from your
                    // discard pile to your hand."
      return optionalReturnFromDiscard(cardId, player, playId,
        c => CardType(c) === "Unit" && TraitContains(c, "Republic", player),
        "Return a Republic unit from your discard pile to your hand?");
    case "SHD_044": // Razor Crest — "When Played: You may return an upgrade from your discard pile
                    // to your hand."
      return optionalReturnFromDiscard(cardId, player, playId,
        c => CardType(c) === "Upgrade",
        "Return an upgrade from your discard pile to your hand?");
    case "SHD_260": // Street Gang Recruiter — "When Played: You may return an Underworld card from
    case "LAW_261": // your discard pile to your hand." Any card type.
      return optionalReturnFromDiscard(cardId, player, playId,
        c => TraitContains(c, "Underworld", player),
        "Return an Underworld card from your discard pile to your hand?");
    case "JTL_125": { // Air Superiority — "If you control more space units than an opponent, deal
                      // 4 damage to a ground unit that opponent controls." The comparison is a
                      // condition, not a cost: failing it plays the event for no effect.
      const opponent125 = GetOtherPlayer(player);
      if (GetUnitsForPlayer(player).filter(u => CardArena(u.cardId) === "Space").length
          <= GetUnitsForPlayer(opponent125).filter(u => CardArena(u.cardId) === "Space").length) {
        return null;
      }
      const enemyGround125 = GetUnitsForPlayer(opponent125)
        .filter(u => CardArena(u.cardId) === "Ground")
        .map(u => u.playId);
      if (enemyGround125.length === 0) return null;
      return mandatoryTarget(cardId, player, enemyGround125);
    }
    case "LAW_214": { // Boba Fett — "When Played/On Attack: You may pay 1 resource. If you do,
                      // deal 3 damage to a ground unit." Boba himself is a legal target, so the
                      // ground list is never empty when he enters the ground arena.
      if (AllGroundUnits().length === 0) return null;
      return optionalPayResource("LAW_214", player,
        "Pay 1 resource to deal 3 damage to a ground unit?", { sourcePlayId: playId });
    }
    case "LAW_198": { // Dogged Pursuers — "When Played: You may pay 1 resource. If you do, deal 2
                      // damage to a ground unit." Boba Fett's When Played for 2; it is itself a
                      // legal target.
      if (AllGroundUnits().length === 0) return null;
      return optionalPayResource("LAW_198", player,
        "Pay 1 resource to deal 2 damage to a ground unit?", { sourcePlayId: playId });
    }
    case "IC27_054": // reprint of SOR_073
    case "SOR_073": { // Moment of Peace — "Give a Shield token to a unit."
      const allUnits073 = AllUnits();
      if (allUnits073.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits073.map(u => u.playId));
    }
    case "SOR_241": { // Wing Leader — "When Played: Give 2 Experience tokens to another friendly REBEL unit."
      // No ready requirement — "another friendly Rebel unit" includes exhausted ones.
      const friendlyRebels241 = GetUnitsForPlayer(player)
        .filter(u => u.playId !== playId && TraitContains(u.cardId, "Rebel", u.controller, u.playId));
      if (friendlyRebels241.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        sourcePlayId: playId,
        fromPlayIds: friendlyRebels241.map(u => u.playId),
        continuation: null,
      };
    }
    case "SHD_077": { // Evidence of the Crime — "Take control of an upgrade that costs 3 or less and
                      // attach it to an eligible unit of your choice." Mandatory. Tokens have no
                      // printed cost, so they never qualify; leaders can't change control. Only
                      // upgrades with somewhere legal to go are offered.
      const gs077 = GetGame()?.currentGameState;
      if (!gs077) return null;
      const pool077 = AllUnits().flatMap(u => u.upgrades
        .filter(upg => !IsTokenUpgrade(upg.cardId) && !CardIsLeader(upg.cardId)
          && (CardCost(upg.cardId) ?? 0) <= 3
          && UpgradeDestinationsOnControlChange(upg.cardId, gs077, player, u.playId).length > 0)
        .map(upg => upg.playId));
      if (pool077.length === 0) return null;
      return mandatoryTarget(cardId, player, pool077);
    }
    case "SHD_109": { // Endless Legions — the unit resources are what can be revealed and played.
      const gs109 = GetGame()?.currentGameState;
      if (!gs109) return null;
      const unitResources109 = GetPlayer(gs109, player).resources
        .filter(r => CardType(r.cardId) === "Unit")
        .map(r => r.playId);
      return buildEndlessLegionsOffer(player, unitResources109, null);
    }
    case "TWI_089": { // Consolidation of Power — step 1: "Choose any number of friendly units."
                      // The free play and the defeat follow once the choice is known.
      const friendly089 = GetUnitsForPlayer(player);
      if (friendly089.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "TWI_089",
        player,
        fromPlayIds: friendly089.map(u => u.playId),
        needsMultiple: true,
        maxTargets: friendly089.length,
        helperText: "Choose any number of friendly units. You may play a unit from your hand costing up to their combined power for free; then they are defeated.",
        continuation: null,
      } satisfies AbilityTargetPending;
    }
    case "ASH_038": // Purrgil Ultra — When Played half; its When Defeated calls the same builder.
      return buildPurrgilUltraOffer(player, playId);
    case "JTL_083": { // Pantoran Starship Thief — "When Played: You may pay 3 resources. If you do,
                      // attach this unit as an upgrade to a Fighter or Transport unit without a Pilot
                      // on it. Take control of that unit." Offered only when it can go somewhere and
                      // the 3 can be paid; the payment happens on Yes (this runs twice for units).
      const gs083 = GetGame()?.currentGameState;
      if (!gs083 || !playId) return null;
      if (spendableFor(gs083, player) < 3 || PilotlessFighterOrTransportPlayIds(gs083).length === 0) return null;
      return {
        type: "ability-option",
        cardId: "JTL_083",
        player,
        sourcePlayId: playId,
        helperText: "Pay 3 resources to attach this unit as a Pilot to a Fighter or Transport and take control of it?",
        yesLabel: "Pay 3",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "JTL_126": { // Eject — "Detach a Pilot upgrade, move it to the ground arena as a unit, and
                      // exhaust it. Draw a card." The draw happens even with no Pilot to eject.
      const gs126 = GetGame()?.currentGameState;
      if (!gs126) return null;
      const pilots126 = AllUnits().flatMap(u => u.upgrades.filter(upg => IsPilotUpgrade(upg.cardId) && !IsTokenUpgrade(upg.cardId)).map(upg => upg.playId));
      if (pilots126.length === 0) {
        DrawCardForPlayer(gs126, GetGame()!.gameLog, player);
        return null;
      }
      return mandatoryTarget(cardId, player, pilots126);
    }
    case "IC27_143": { // Wat Tambor (Warped Warbling) — "When Played: You may attack with a unit."
      const attackers143 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers143.length === 0) return null;
      return optionalTarget(cardId, player, attackers143.map(u => u.playId), "Attack with a unit?", { yesLabel: "Attack" });
    }
    case "IC27_193": // reprint of JTL_253
    case "JTL_253": { // Coordinated Front — "You may give a ground unit +2/+2 for this phase. You may give
                      // a space unit +2/+2 for this phase." Two independent optional picks: the space
                      // step rides as the ground step's continuation, so declining one keeps the other.
      const ground253 = AllGroundUnits();
      const space253 = AllSpaceUnits();
      const spaceStep253 = space253.length === 0 ? null
        : optionalTarget("JTL_253_space", player, space253.map(u => u.playId), "Give a space unit +2/+2 for this phase?", { yesLabel: "Give +2/+2" });
      if (ground253.length === 0) return spaceStep253;
      return optionalTarget("JTL_253", player, ground253.map(u => u.playId), "Give a ground unit +2/+2 for this phase?",
        { yesLabel: "Give +2/+2", continuation: spaceStep253 });
    }
    case "JTL_262": { // Evasive Maneuver — "Exhaust a unit." Either side.
      const units262 = AllUnits();
      if (units262.length === 0) return null;
      return mandatoryTarget(cardId, player, units262.map(u => u.playId));
    }
    case "JTL_217": { // Death Space Skirmisher — "When Played: If you control another space unit, you may
                      // exhaust a unit." The condition is checked now (offer only — safe on the preview run).
      const gs217 = game.currentGameState;
      if (!GetPlayer(gs217, player).spaceArena.some(u => u.playId !== playId)) return null;
      const units217 = AllUnits();
      if (units217.length === 0) return null;
      return optionalTarget(cardId, player, units217.map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust" });
    }
    case "LAW_061": { // Asajj Ventress (Reluctant Hunter) — "When Played: You may ready another Bounty Hunter unit."
      const gs061 = game.currentGameState;
      const hunters061 = AllUnits().filter(u => u.playId !== playId && !u.ready && CanUnitReady(gs061, u)
        && TraitContains(u.cardId, "Bounty Hunter", u.controller, u.playId));
      if (hunters061.length === 0) return null;
      return optionalTarget(cardId, player, hunters061.map(u => u.playId), "Ready another Bounty Hunter unit?", { yesLabel: "Ready" });
    }
    case "JTL_205": { // Commence Patrol — "Put another card in a discard pile on the bottom of its owner's
                      // deck. If you do, create an X-Wing token." Mandatory; either player's discard.
      const gs205 = game.currentGameState;
      const cards205 = [...gs205.player1.discard, ...gs205.player2.discard].filter(d => d.playId !== playId);
      if (cards205.length === 0) return null;
      return mandatoryTarget(cardId, player, cards205.map(d => d.playId));
    }
    case "IC27_177": // reprint of LOF_223
    case "LOF_223": { // Force Illusion — "Exhaust an enemy unit. A friendly unit gains Sentinel for this
                      // phase." Step 1 is the enemy pick; with no enemy unit the Sentinel step comes
                      // straight away (see applyAbilityEffect).
      const enemies223 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemies223.length > 0) return mandatoryTarget(cardId, player, enemies223.map(u => u.playId));
      const friendly223 = GetUnitsForPlayer(player);
      if (friendly223.length === 0) return null;
      return mandatoryTarget("LOF_223_friendly", player, friendly223.map(u => u.playId));
    }
    case "IC27_134": // reprint of SHD_179
    case "SHD_179": { // Desperate Attack — "Attack with a damaged unit. It gets +2/+0 for this attack."
                      // Readiness is required (unlike Dogfight); the +2 is applied once the unit is chosen.
      const damaged179 = GetUnitsForPlayer(player).filter(u => u.damage > 0 && u.ready && CanUnitAttack(u));
      if (damaged179.length === 0) return null;
      return mandatoryTarget(cardId, player, damaged179.map(u => u.playId));
    }
    case "IC27_095": // reprint of JTL_124
    case "JTL_124": { // Tandem Assault — "Attack with a space unit. If you do, attack with a ground
                      // unit, and that ground unit gets +2/+0 for this attack." Step 1: the space unit.
      const gs124 = GetGame()?.currentGameState;
      if (!gs124) return null;
      const space124 = GetPlayer(gs124, player).spaceArena.filter(u => u.ready && CanUnitAttack(u));
      if (space124.length === 0) return null;
      return mandatoryTarget(cardId, player, space124.map(u => u.playId));
    }
    case "JTL_129": { // Focus Fire — "Choose a unit. Each friendly Vehicle unit in the same arena
                      // deals damage equal to its power to that unit." Only units in an arena where
                      // you control a Vehicle are worth choosing; arenas are read live.
      const gs129 = GetGame()?.currentGameState;
      if (!gs129) return null;
      const mine129 = GetPlayer(gs129, player);
      const hasVehicle129 = (zone: "groundArena" | "spaceArena") =>
        mine129[zone].some(u => TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      const eligible129 = (["groundArena", "spaceArena"] as const)
        .filter(hasVehicle129)
        .flatMap(zone => [...gs129.player1[zone], ...gs129.player2[zone]]);
      if (eligible129.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible129.map(u => u.playId));
    }
    case "JTL_131": { // Turbolaser Salvo — "Choose an arena. A friendly space unit deals damage equal
                      // to its power to each enemy unit in that arena." No space unit, nothing to do.
      const gs131 = GetGame()?.currentGameState;
      if (!gs131 || GetPlayer(gs131, player).spaceArena.length === 0) return null;
      return {
        type: "choose-one",
        cardId: "JTL_131",
        player,
        options: [{ id: "ground", label: "Ground arena" }, { id: "space", label: "Space arena" }],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "JTL_089": // The Invisible Hand — When Played half; completing an attack calls the same builder.
      return buildInvisibleHandOffer(player, null);
    case "IC27_064": // reprint of JTL_088
    case "JTL_088": // Captain Phasma — When Played half of "When Played/On Attack".
      return buildPhasmaOnMyCommandOffer(player, playId, null);
    case "JTL_076": { // Covering the Wing — "Create an X-Wing token. You may give a Shield token to
                      // another unit." Events resolve once, so the token is made here. "Another" is
                      // relative to the new X-Wing: every other unit, either side, may take the Shield.
      const gs076 = GetGame()?.currentGameState;
      if (!gs076) return null;
      const xWing076 = CreateXWing(gs076, player, GetGame()!.gameLog, "JTL_076");
      const others076 = AllUnits().filter(u => u.playId !== xWing076.playId);
      if (others076.length === 0) return null;
      return optionalTarget(cardId, player, others076.map(u => u.playId),
        "Give a Shield token to another unit?", { yesLabel: "Give Shield" });
    }
    case "JTL_041": // Annihilator — the When Played half of "When Played/When Defeated: You may
                    // defeat an enemy unit. If you do, search its controller's deck and hand…".
                    // Only an offer (no side effect), so the unit preview's second run is harmless.
      return buildAnnihilatorOffer(player);
    case "JTL_232": { // Jump to Lightspeed — "Return a friendly space unit and any number of
                      // non-leader upgrades on it to their owners' hands. The next time you play a
                      // copy of that unit this phase, you may play it for free." The unit clause has
                      // no "non-leader" restriction, so the question here is NOT IsLeaderUnit: a
                      // Vehicle with a leader Pilot is a legal target (the leader goes back to its
                      // zone), and it is only the leader's own CARD that cannot go to a hand.
      const space232 = GetPlayer(game.currentGameState, player).spaceArena.filter(u => !CardIsLeader(u.cardId));
      if (space232.length === 0) return null;
      return mandatoryTarget(cardId, player, space232.map(u => u.playId));
    }
    case "JTL_144": { // No Disintegrations — "Deal damage to a non-leader unit equal to 1 less than
                      // its remaining HP." Either side; the amount is read when it resolves.
      const nonLeaders144 = AllUnits().filter(u => !Unit.FromInterface(u).IsLeader());
      if (nonLeaders144.length === 0) return null;
      return mandatoryTarget(cardId, player, nonLeaders144.map(u => u.playId));
    }
    case "JTL_078": { // Direct Hit — "Defeat a non-leader Vehicle unit." A Vehicle with a leader Pilot
                      // on it is a leader unit.
      const vehicles078 = AllUnits().filter(u =>
        !Unit.FromInterface(u).IsLeader()
        && TraitContains(u.cardId, "Vehicle", u.controller, u.playId)
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      if (vehicles078.length === 0) return null;
      return mandatoryTarget(cardId, player, vehicles078.map(u => u.playId));
    }
    case "IC27_069": // reprint of JTL_091
    case "JTL_091": { // Apology Accepted — "Defeat a friendly unit. You may give 2 Experience tokens to
                      // a unit." The Experience isn't conditional on the defeat, so with no friendly
                      // unit it's still offered.
      const friendly091 = GetUnitsForPlayer(player);
      if (friendly091.length > 0) return mandatoryTarget(cardId, player, friendly091.map(u => u.playId));
      const all091 = AllUnits();
      if (all091.length === 0) return null;
      return optionalTarget("JTL_091_xp", player, all091.map(u => u.playId),
        "Give 2 Experience tokens to a unit?", { yesLabel: "Give Experience" });
    }
    case "SHD_142": // Pre Vizsla — When Played half; the On Attack half calls the same builder.
      return buildPreVizslaOffer(player, playId, null);
    case "SHD_106": { // Rule with Respect — "A friendly unit captures each enemy non-leader unit that
                      // attacked your base this phase." Pick the captor here; the victims are
                      // re-read when it's chosen. Nothing to capture → no prompt.
      const friendly106 = GetUnitsForPlayer(player);
      if (friendly106.length === 0 || EnemyNonLeadersThatAttackedBase(player).length === 0) return null;
      return mandatoryTarget(cardId, player, friendly106.map(u => u.playId));
    }
    case "SHD_131": // Take Captive — TWI_128 is the reprint; identical text.
    case "TWI_128": { // Take Captive "A friendly unit captures an enemy non-leader unit in the same arena."
      // Capturing is not an attack — an exhausted unit can be the captor.
      const friendlyUnits = GetUnitsForPlayer(player);
      if (friendlyUnits.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: friendlyUnits.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_224": { // Change of Heart — "Take control of a non-leader unit."
      const allNonLeaders = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]
        .filter(u => !IsLeaderUnit(u));
      if (allNonLeaders.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: allNonLeaders.map(u => u.playId),
        continuation: null,
      };
    }
    case "SHD_229": { // Ma Klounkee — "Return a friendly non-leader Underworld unit to its owner's
                      // hand. If you do, deal 3 damage to a unit."
      const underworld229 = GetUnitsForPlayer(player)
        .filter(u => !IsLeaderUnit(u) && TraitContains(u.cardId, "Underworld", player, u.playId));
      if (underworld229.length === 0) return null; // no bounce target — the whole card fizzles
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: underworld229.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_222": // Waylay — "Return a non-leader unit to its owner's hand."
    case "TWI_226": { // reprint of SOR_222
      const allNonLeaders = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]
        .filter(u => !IsLeaderUnit(u));
      if (allNonLeaders.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: allNonLeaders.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_176":
    case "SEC_184": { // ISB Agent — "When Played: You may reveal an event from your hand. If you do, deal 1 damage to a unit."
      const pStateIsb = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      const hasEvent = pStateIsb.hand.some(c => CardType(c.cardId) === "Event");
      if (!hasEvent) return null;
      const allUnitsIsb = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)];
      if (allUnitsIsb.length === 0) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Reveal an event from your hand to deal 1 damage to a unit?",
        yesLabel: "Reveal",
        noLabel: "Skip",
        onYes: {
          type: "play-from-hand",
          cardId,
          player,
        },
        continuation: null,
      };
    }
    case "SOR_252": { // Restock — "Choose up to 4 cards in a discard pile. Put them on the bottom of their owner's deck in a random order."
      const gs252 = game.currentGameState;
      const combined = [...gs252.player1.discard, ...gs252.player2.discard];
      if (combined.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "SOR_252",
        player,
        maxCount: 4,
        eligiblePlayIds: combined.map(d => d.playId),
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "SEC_062": { // Bardottan Ornithopter — "When Played: You may disclose Vigilance. If you do, draw a card."
      if (!CanDisclose(player, ["Vigilance"])) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Disclose Vigilance to draw a card?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player },
        continuation: null,
      };
    }
    case "LOF_123": { // Directed by the Force — "The Force is with you (create your Force token).
                      // You may play a unit from your hand (paying its cost)."
      // The token is created FIRST and unconditionally, so it is available to help pay for
      // whatever gets played next.
      CreateForceToken(player, game.gameLog, cardId);
      if (!PlayerHasUnitsInHand(player)) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Play a unit from your hand (paying its cost)?",
        yesLabel: "Play a unit",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player },
        continuation: null,
      };
    }
    case "SEC_048": // Captain Rex — "When Played/When this unit completes an attack: Give this
                    // unit and an enemy unit Sentinel for this phase."
      return buildCaptainRexSentinel(player, playId, null);
    case "SEC_109": { // Diplomatic Envoy — "When Played: You may disclose Command. If you do, the
                      // next unit you play this phase gains Ambush for this phase."
      if (!CanDisclose(player, ["Command"])) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Disclose Command to give your next unit this phase Ambush?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player },
        continuation: null,
      };
    }
    case "JTL_092": { // Scramble Fighters — "Create 8 TIE Fighter tokens and ready them.
                      // They can't attack bases for this phase."
      const gs092 = game.currentGameState;
      for (let i = 0; i < 8; i++) {
        const tie = CreateTieFighter(gs092, player, game.gameLog, i === 0 ? cardId : undefined);
        ReadyUnit(gs092, tie); // tokens are created exhausted; this one says "and ready them"
        // The no-base restriction is per token, by the shared `<cardId>_no_base` convention.
        gs092.currentEffects.push({
          cardId: "JTL_092_no_base",
          duration: "Phase",
          affectedPlayer: player,
          targetPlayId: tie.playId,
        });
      }
      game.gameLog.push(`${CardTitle(cardId)}: created 8 ready TIE Fighters (they can't attack bases this phase).`);
      return null;
    }
    case "SEC_031": // Nute Gunray — "When Played/On Attack: You may give another friendly Official unit Sentinel for this phase."
      return NuteGunrayOffer(player, playId, null);
    case "SEC_056": { // Escape Pod — "When Played: You may have this unit capture a friendly non-Vehicle, non-leader unit."
      const victims056 = GetUnitsForPlayer(player).filter(u => u.playId !== playId && !IsLeaderUnit(u)
        && !TraitContains(u.cardId, "Vehicle", player, u.playId));
      if (victims056.length === 0) return null;
      return optionalTarget(cardId, player, victims056.map(u => u.playId), "Have Escape Pod capture a friendly unit?", { yesLabel: "Capture", sourcePlayId: playId });
    }
    case "SEC_084": { // Mas Amedda — "When Played: Give an Experience token to each of up to 2 other Official units."
      const officials084 = AllUnits().filter(u => u.playId !== playId && TraitContains(u.cardId, "Official", u.controller, u.playId));
      if (officials084.length === 0) return null;
      return { type: "budget-select", cardId, player, eligiblePlayIds: officials084.map(u => u.playId), maxCount: 2, continuation: null } satisfies BudgetSelectPending;
    }
    case "SEC_149": { // Kaydel Connix — "When Played: You may defeat all non-unique upgrades on a unit."
      const hosts149 = AllUnits().filter(u => u.upgrades.some(x => !CardIsUnique(x.cardId)));
      if (hosts149.length === 0) return null;
      return optionalTarget(cardId, player, hosts149.map(u => u.playId), "Defeat all non-unique upgrades on a unit?", { yesLabel: "Defeat them" });
    }
    case "SEC_183": { // Topple the Summit (Event) — "Deal 3 damage to each damaged unit."
      const damaged183 = AllUnits().filter(u => u.damage > 0).map(u => u.playId);
      for (const id of damaged183) DealDamageToUnit(game.currentGameState, cardId, id, 3, game.gameLog, player);
      game.gameLog.push(`${CardTitle(cardId)}: dealt 3 damage to each damaged unit.`);
      return null; // the sweep after the event resolves takes the defeated units
    }
    case "LOF_147": { // Kit Fisto's Aethersprite — "When Played: You may defeat any number of upgrades on a unit."
      const hosts147 = AllUnits().filter(u => u.upgrades.length > 0);
      if (hosts147.length === 0) return null;
      return optionalTarget(cardId, player, hosts147.map(u => u.playId), "Defeat upgrades on a unit?", { yesLabel: "Choose a unit" });
    }
    case "LOF_185": { // Baylan Skoll — "When Played: You may use the Force. If you do, return a non-leader unit that
                      // costs 4 or less to its owner's hand. Then, its owner may play it for free."
      if (!HasTheForce(player) || BaylanTargets(player).length === 0) return null;
      return { type: "ability-option", cardId, player, sourcePlayId: playId, helperText: "Use the Force to return a unit that costs 4 or less?", yesLabel: "Use the Force", continuation: null };
    }
    case "LOF_191": { // BD-1 — "When Played: Choose another friendly unit. While this unit is in play, the chosen unit
                      // gets +1/+0 and gains Saboteur."
      const others191 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others191.length === 0) return null;
      return { type: "ability-target", cardId, player, sourcePlayId: playId, fromPlayIds: others191.map(u => u.playId), continuation: null } satisfies AbilityTargetPending;
    }
    case "SEC_068": { // Lando Calrissian (Trust Me) — "When Played: You may choose an enemy unit and another friendly
                      // non-leader unit. If you do, heal 6 damage from your base and the enemy unit captures the
                      // friendly unit."
      const enemies068 = GetUnitsForPlayer(GetOtherPlayer(player));
      const friends068 = GetUnitsForPlayer(player).filter(u => u.playId !== playId && !IsLeaderUnit(u));
      if (enemies068.length === 0 || friends068.length === 0) return null;
      return optionalTarget(cardId, player, enemies068.map(u => u.playId), "Choose an enemy unit to capture one of your units (heal 6 from your base)?", { yesLabel: "Choose", sourcePlayId: playId });
    }
    case "SEC_103": { // Mon Mothma (Clinging to Hope) — "When Played: You may attack with any number of other units
                      // (one at a time), even if those units are exhausted. They can't attack bases for these attacks."
      if (!GetUnitsForPlayer(player).some(u => u.playId !== playId && CanUnitAttack(u))) return null;
      return { type: "ability-option", cardId, player, sourcePlayId: playId, helperText: "Attack with other units (even exhausted; not bases)?", yesLabel: "Attack", continuation: null };
    }
    case "SEC_143": // The Elite Squad — "When Played: You may deal 2 damage to another unique unit."
      return EliteSquadOffer(player, playId, null);
    case "HMW_186": // Mining Guild Trespasser — "When Played: You may deal 2 damage to a base and 2 damage to an enemy unit."
      return { type: "ability-option", cardId, player, helperText: "Deal 2 damage to a base and 2 damage to an enemy unit?", yesLabel: "Deal damage", continuation: null };
    case "HMW_195": { // Catch the Scent (Event) — "Create 2 Beast tokens and ready 1 of them."
      const beast195 = CreateBeast(game.currentGameState, player, game.gameLog, cardId);
      CreateBeast(game.currentGameState, player, game.gameLog, cardId);
      ReadyUnit(game.currentGameState, beast195);
      return null;
    }
    case "HMW_221": // Teeka — "When Played: Choose one: Give a unit Sentinel for this phase. / A unit loses Sentinel for this phase."
      return { type: "choose-one", cardId, player, options: [{ id: "give", label: "Give a unit Sentinel" }, { id: "lose", label: "A unit loses Sentinel" }], continuation: null } satisfies ChooseOnePending;
    case "HMW_222": { // Sandcrawler Sales Team — "When Played: If you control a Tatooine base, you may return an upgrade that
                      // costs 3 or less to its owner's hand."
      const base222 = GetPlayer(game.currentGameState, player).base.cardId;
      if (!TraitContains(base222, "Tatooine", player)) return null;
      return CheapUpgradeBounceOffer(cardId, player);
    }
    case "HMW_230": { // Raiding Party — "When Played: If you control another Tusken unit or a Tatooine base, you may
                      // exhaust a ground unit."
      const p230 = GetPlayer(game.currentGameState, player);
      const qualifies230 = GetUnitsForPlayer(player).some(u => u.playId !== playId && TraitContains(u.cardId, "Tusken", player, u.playId))
        || TraitContains(p230.base.cardId, "Tatooine", player);
      const ground230 = AllGroundUnits();
      if (!qualifies230 || ground230.length === 0) return null;
      return optionalTarget(cardId, player, ground230.map(u => u.playId), "Exhaust a ground unit?", { yesLabel: "Exhaust" });
    }
    case "HMW_232": { // Mon Cal Cruiser — "When Played: Choose one: Attack with a unit. It gets +2/+0 for this attack. / Look
                      // at an opponent's hand. You may discard a card from it. If you do, they draw a card."
      return { type: "choose-one", cardId, player, options: [{ id: "attack", label: "Attack with a unit (+2/+0)" }, { id: "look", label: "Look at your opponent's hand" }], continuation: null } satisfies ChooseOnePending;
    }
    case "HMW_240": { // Sandstorm (Event) — "Choose an arena. Give a Weakness token to each exhausted enemy unit in that arena."
      return { type: "choose-one", cardId, player, options: [{ id: "ground", label: "Ground arena" }, { id: "space", label: "Space arena" }], continuation: null } satisfies ChooseOnePending;
    }
    case "HMW_130": { // Emerie Karr (For Your Own Good) — "When Played: You may deal 1 damage to another
                      // ground unit. If you control that unit, the next unit you play this phase
                      // costs 1 resource less." The discount is armed by the target handler.
      const ground130 = AllGroundUnits().filter(u => u.playId !== playId);
      if (ground130.length === 0) return null;
      return optionalTarget(cardId, player, ground130.map(u => u.playId),
        "Deal 1 damage to another ground unit?", { yesLabel: "Deal 1 damage" });
    }
    case "HMW_194": { // Run Amok (Event) — "Create a Beast token. Deal 1 damage to a friendly ground unit
                      // and 1 damage to an enemy ground unit." The Beast exists before the targets are
                      // chosen, so it is itself a legal friendly one. Both are chosen first and dealt
                      // together; with no enemy ground unit the friendly half still resolves.
      CreateBeast(game.currentGameState, player, game.gameLog, cardId);
      const friendly194 = AllGroundUnits().filter(u => u.controller === player);
      if (friendly194.length === 0) return null;
      return mandatoryUnitTarget("HMW_194_friendly", player, friendly194.map(u => u.playId));
    }
    case "HMW_207": { // Maim (Event) — "Deal 1 damage to a unit and exhaust it."
      const units207 = AllUnits();
      if (units207.length === 0) return null;
      return mandatoryUnitTarget(cardId, player, units207.map(u => u.playId));
    }
    case "HMW_238": { // Exploit Confidence (Event) — "Return a non-leader unit with 6 or more power to its
                      // owner's hand." Power is read live, upgrades and buffs included.
      const big238 = AllUnits().filter(u => !IsLeaderUnit(u)
        && Unit.FromInterface(u).CurrentPower() >= 6
        && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
      if (big238.length === 0) return null;
      return mandatoryUnitTarget(cardId, player, big238.map(u => u.playId));
    }
    case "HMW_241": { // Howl (Event) — "Create a Beast token. You may return a non-leader unit to its owner's hand."
      CreateBeast(game.currentGameState, player, game.gameLog, cardId);
      const bounce241 = AllUnits().filter(u => !IsLeaderUnit(u) && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
      if (bounce241.length === 0) return null;
      return optionalTarget(cardId, player, bounce241.map(u => u.playId), "Return a non-leader unit to its owner's hand?", { yesLabel: "Return" });
    }
    case "HMW_243": { // Sun Fac — "When Played: Give a unit Grit for this phase."
      const units243 = AllUnits();
      if (units243.length === 0) return null;
      return mandatoryTarget(cardId, player, units243.map(u => u.playId));
    }
    case "HMW_263": // Wrecker (Wrecking the Empire) — "When Played: Each player chooses a unit they control. Deal 3 damage to
                    // each chosen unit." You choose first (Wrecker himself is a legal choice), then your opponent.
      return mandatoryTarget("HMW_263_mine", player, GetUnitsForPlayer(player).map(u => u.playId));
    case "HMW_272": // Growth (Event) — "Create a Beast token. Heal 3 damage from your base. Draw a card."
      CreateBeast(game.currentGameState, player, game.gameLog, cardId);
      HealBaseForPlayer(game.currentGameState, player, 3, game.gameLog, cardId);
      DrawCardForPlayer(game.currentGameState, game.gameLog, player);
      return null;
    case "SEC_129": { // With Thunderous Applause — "Give a unit +2/+2 for this phase. You may disclose Command.
                      // If you do, give another unit +2/+2 for this phase." The disclose is offered once the
                      // first unit is chosen (see the SEC_129 target handler).
      const units129 = AllUnits();
      if (units129.length === 0) return null;
      return mandatoryTarget(cardId, player, units129.map(u => u.playId));
    }
    case "SEC_181": { // Unauthorized Investigation — "Create a Spy token. You may disclose Aggression. If you do, create another Spy token."
      CreateSpy(game.currentGameState, player, game.gameLog, cardId);
      if (!CanDisclose(player, ["Aggression"])) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        helperText: "Disclose Aggression to create another Spy token?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player },
        continuation: null,
      };
    }
    case "SEC_182": { // Charged with Treason — "You may disclose AggressionAggression. If you do, deal 5 damage to a unit."
      if (!CanDisclose(player, ["Aggression", "Aggression"])) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        helperText: "Disclose AggressionAggression to deal 5 damage to a unit?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player },
        continuation: null,
      };
    }
    case "SOR_235": { // Galactic Ambition — "Play a non-Heroism unit from your hand for free. Deal damage to your base equal to its cost."
      const pState235 = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      const hasEligible235 = pState235.hand.some(c => CardType(c.cardId) === "Unit" && !CardAspects(c.cardId).includes("Heroism"));
      if (!hasEligible235) return null;
      return { type: "play-from-hand", cardId: "SOR_235", player };
    }
    case "JTL_155": { // They Hate That Ship — "An opponent creates 2 TIE Fighter tokens and readies
                      // them. Then, play a Vehicle unit from your hand. It costs 3 resources less."
                      // Events resolve once, so the tokens can be created inline. The play step is
                      // skipped when no Vehicle in hand is affordable even with the discount.
      const gs155 = game.currentGameState;
      const opponent155 = GetOtherPlayer(player);
      for (let i = 0; i < 2; i++) {
        const tie = CreateTieFighter(gs155, opponent155, game.gameLog, i === 0 ? cardId : undefined);
        ReadyUnit(gs155, tie); // tokens are created exhausted; "and readies them"
      }
      const eligible155 = GetPlayer(gs155, player).hand
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => IsVehicleUnitCard(c.cardId, player) && CardIsPlayable(gs155, player, c.cardId, 3))
        .map(({ i }) => i);
      if (eligible155.length === 0) return null;
      return {
        type: "play-from-hand",
        cardId,
        player,
        costReduction: 3,
        eligibleHandIndices: eligible155,
      };
    }
    case "TWI_225": { // Now There Are Two of Them — "If you control exactly one unit, play a
                      // non-Vehicle unit from your hand that shares a Trait with the unit you
                      // control. It costs 5 resources less." Offered only when something qualifies
                      // and is affordable at the discount; declinable like any play from hand.
      const gs225 = game.currentGameState;
      const units225 = GetUnitsForPlayer(player);
      if (units225.length !== 1) return null;
      // Traits as they stand now: the unit's may be granted (upgrades) or suppressed, so each
      // candidate trait is re-checked on both cards rather than read off the printed lists.
      const sole225 = units225[0];
      const shares225 = (handCardId: string) =>
        [...new Set([...UnitTraits(sole225), ...CardTraits(handCardId)])].some(t =>
          TraitContains(sole225.cardId, t, player, sole225.playId) && TraitContains(handCardId, t, player));
      const eligible225 = GetPlayer(gs225, player).hand
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => CardType(c.cardId) === "Unit"
          && !IsVehicleUnitCard(c.cardId, player)
          && shares225(c.cardId)
          && CardIsPlayable(gs225, player, c.cardId, 5))
        .map(({ i }) => i);
      if (eligible225.length === 0) return null;
      return {
        type: "play-from-hand",
        cardId,
        player,
        costReduction: 5,
        eligibleHandIndices: eligible225,
        optional: true,
      };
    }
    case "SOR_219": { // Sneak Attack — "Play a unit from your hand. It costs 3 less and enters play ready. At the start of the regroup phase, defeat it."
      const pState219 = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      const hasUnit219 = pState219.hand.some(c => CardType(c.cardId) === "Unit");
      if (!hasUnit219) return null;
      return {
        type: "play-from-hand",
        cardId: "SOR_219",
        player,
      };
    }
    case "IC27_092": // reprint of JTL_119
    case "JTL_119": { // Resupply Carrier — "You may put the top card of your deck into play as a resource."
      if (GetPlayer(game.currentGameState, player).deck.length === 0) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        sourcePlayId: playId,
        helperText: "Put the top card of your deck into play as a resource?",
        yesLabel: "Put into play",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "IC27_131": // reprint of JTL_164
    case "JTL_164": { // Cham Syndulla — "If an opponent controls more resources than you, you may put
                      // the top card of your deck into play as a resource." Only offered (never
                      // applied) here, so the unit preview's second run is harmless.
      const gs164 = game.currentGameState;
      const mine164 = GetPlayer(gs164, player);
      if (GetPlayer(gs164, GetOtherPlayer(player)).resources.length <= mine164.resources.length) return null;
      if (mine164.deck.length === 0) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        sourcePlayId: playId,
        helperText: "Put the top card of your deck into play as a resource?",
        yesLabel: "Put into play",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "JTL_096": { // Blue Leader — "You may pay 2 resources. If you do, move this unit to the ground arena and give 2 Experience tokens to it."
      if (!playId) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: `Pay 2 resources to move ${CardTitle(cardId)} to the ground arena and give 2 Experience tokens?`,
        yesLabel: "Pay 2",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_147": // Black One — "When Played/When Defeated: You may discard your hand. If you do, draw 3 cards."
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Discard your hand and draw 3 cards?",
        yesLabel: "Discard & Draw 3",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    case "LAW_132": { // The Tree Remembers — "An enemy unit loses all abilities for this phase. If
                      // it costs 3 or less, defeat it." Every enemy unit is a legal target: a unit
                      // that can't be defeated by enemy abilities loses that protection too, so it
                      // is never filtered out here.
      const enemy132 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemy132.length === 0) return null;
      return mandatoryTarget(cardId, player, enemy132.map(u => u.playId));
    }
    case "SHD_079": { // Rival's Fall — "Defeat a unit." Either side, leaders included.
      const eligible079 = AllUnits().filter(u => !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      if (eligible079.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible079.map(u => u.playId));
    }
    case "SHD_078": { // Fell the Dragon — "Defeat a non-leader unit with 5 or more power."
                      // Either side; CURRENT power, so buffs and debuffs both count. Immunity to
                      // enemy defeat only shields a unit from its opponent, not from its own side.
      const eligible078 = AllUnits().filter(u =>
        !Unit.FromInterface(u).IsLeader() // a Vehicle with a leader Pilot is a leader unit
        && Unit.FromInterface(u).CurrentPower() >= 5
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      if (eligible078.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible078.map(u => u.playId));
    }
    case "SHD_039": { // Calculated Lethality — "Defeat a non-leader unit that costs 3 or less. For
                      // each upgrade that was on that unit, give an Experience token to a friendly
                      // unit." Printed cost, matching every other "costs N or less" filter.
      const eligible039 = AllUnits().filter(u =>
        !IsLeaderUnit(u)
        && (CardCost(u.cardId) ?? 0) <= 3
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player));
      if (eligible039.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible039.map(u => u.playId));
    }
    case "TS26_60": { // Take Charge — "Give an Experience token to each of up to 3 units."
                       // "units", not "friendly units" — either side is a legal recipient.
                       // (The cost discount lives in card-playability's playCost chain.)
      const units060 = AllUnits();
      if (units060.length === 0) return null;
      return {
        type: "give-xp-multiple",
        cardId: "TS26_60",
        player,
        maxCount: 3,
        eligiblePlayIds: units060.map(u => u.playId),
        continuation: null,
      } satisfies GiveXpMultiplePending;
    }
    case "IC27_096": // reprint of SHD_130
    case "SHD_130": { // Moment of Glory — "Give a unit +4/+4 for this phase." Either side.
      const units130 = AllUnits();
      if (units130.length === 0) return null;
      return mandatoryTarget(cardId, player, units130.map(u => u.playId));
    }
    case "SHD_051": { // Mystic Reflection — "Give an enemy unit –2/–0 for this phase. If you
                      // control a Force unit, give the enemy unit –2/–2 for this phase instead."
                      // The Force condition is read when the effect applies, not here.
      const enemy051 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemy051.length === 0) return null;
      return mandatoryTarget(cardId, player, enemy051.map(u => u.playId));
    }
    case "JTL_079": { // Out the Airlock — "Give a unit –5/–5 for this phase." Either side.
      const units079 = AllUnits();
      if (units079.length === 0) return null;
      return mandatoryTarget(cardId, player, units079.map(u => u.playId));
    }
    case "HMW_058": { // Mysterious Disappearance — "A player chooses a non-leader unit they
                      // control. You may defeat that unit. If you do, that player creates a Beast
                      // token." A player with nothing to choose can't be the one chosen; with a
                      // single candidate there is nothing to ask, and with none the event fizzles.
      const players058 = MysteriousDisappearancePlayers(player);
      if (players058.length === 0) return null;
      if (players058.length === 1) return buildMysteriousDisappearancePick(player, players058[0], null);
      return {
        type: "choose-one",
        cardId,
        player,
        options: [
          { id: "you", label: "You" },
          { id: "opponent", label: "Opponent" },
        ],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "HMW_149": { // Log Trap — "Attack with a friendly unit. Then attack with it again, even if
                      // it's exhausted." The "even if exhausted" belongs to the SECOND attack only,
                      // so the first needs a ready unit. No ready unit: the event does nothing.
      const attackers149 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers149.length === 0) return null;
      return mandatoryTarget(cardId, player, attackers149.map(u => u.playId));
    }
    case "LOF_124": { // Niman Strike — "Attack with a Force unit, even if it's exhausted. It gets
                      // +1/+0 and can't attack bases for this attack." Exhausted units are eligible:
                      // the ready check lives on the initiate-attack path, not this one.
      const attackers124 = GetUnitsForPlayer(player).filter(u =>
        TraitContains(u.cardId, "Force", player, u.playId) && CanUnitAttack(u),
      );
      if (attackers124.length === 0) return null;
      return mandatoryTarget(cardId, player, attackers124.map(u => u.playId));
    }
    case "LOF_227": { // The Will of the Force — "Return a non-leader unit to its owner's hand. …"
      const eligible227 = bounceableUnits(player);
      if (eligible227.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible227.map(u => u.playId));
    }
    case "LAW_246": { // The Axe Forgets — "Return a non-leader unit that costs 3 or less to its owner's hand."
      const eligible246 = bounceableUnits(player).filter(u => CardCost(u.cardId) <= 3);
      if (eligible246.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible246.map(u => u.playId));
    }
    case "SOR_150": { // Heroic Sacrifice — "Draw a card, then attack with a unit. It gets +2/+0 and dies when it deals combat damage."
      // Through the draw helper, not a bare deck→hand move: the draw must be counted and seen by
      // draw reactions, and an empty deck costs the usual 3.
      DrawCardForPlayer(game!.currentGameState, game!.gameLog, player);
      const attackers150 = GetUnitsForPlayer(player, true);
      if (attackers150.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: attackers150.map(u => u.playId),
        continuation: null,
      };
    }
    case "SHD_132": { // Choose Sides — "Choose a friendly non-leader unit and an enemy non-leader unit. Exchange control of those units."
      const friendly132 = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      if (friendly132.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: friendly132.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_092": { // Overwhelming Barrage — choose a friendly unit to buff and spread damage
      const friendly092 = GetUnitsForPlayer(player);
      if (friendly092.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: friendly092.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_178": { // Cartel Spacer — If you control another Cunning unit, exhaust an enemy unit (cost ≤ 4).
      if (!PlayerHasUnitWithAspectInPlay(player, "Cunning", true, playId)) return null;
      const eligible178 = AllUnits().filter(u => u.controller !== player && (CardCost(u.cardId) ?? 0) <= 4);
      if (eligible178.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible178.map(u => u.playId));
    }
    case "SOR_035": { // Lieutenant Childsen — Reveal up to 4 Vigilance cards from hand; give 1 XP per revealed.
      const pState035 = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      const eligibleIndices035 = pState035.hand
        .map((c, i) => ({ i, cardId: c.cardId }))
        .filter(({ cardId }) => CardAspects(cardId).includes("Vigilance"))
        .map(({ i }) => i);
      if (eligibleIndices035.length === 0) return null;
      return {
        type: "reveal-from-hand",
        cardId,
        player,
        eligibleIndices: eligibleIndices035,
        maxCount: 4,
        sourcePlayId: playId ?? "",
        continuation: null,
      } satisfies RevealFromHandPending;
    }
    case "SOR_190": // Lothal Insurgent — auto-resolves in resolveWhenPlayedTrigger
    case "SOR_191": // Vanguard Ace — effect applied in resolveWhenPlayedTrigger
      return null;
    case "SOR_218": { // Asteroid Sanctuary — Exhaust an enemy unit; give Shield to a friendly unit (cost ≤ 3).
      const enemies218 = AllUnits().filter(u => u.controller !== player);
      if (enemies218.length === 0) return null;
      const friendliesEligible218 = AllUnits().filter(u => u.controller === player && (CardCost(u.cardId) ?? 0) <= 3);
      const shieldStep: PendingResolution = friendliesEligible218.length > 0
        ? mandatoryTarget("SOR_218_shield", player, friendliesEligible218.map(u => u.playId))
        : null as unknown as PendingResolution;
      return { type: "ability-target", cardId, player, fromPlayIds: enemies218.map(u => u.playId), continuation: friendliesEligible218.length > 0 ? shieldStep : null };
    }
    case "SOR_231": { // TIE Advanced — Give 2 XP to another friendly Imperial unit.
      const imperials231 = AllUnits().filter(u => u.controller === player && u.playId !== playId && TraitContains(u.cardId, "Imperial", player, u.playId));
      if (imperials231.length === 0) return null;
      return mandatoryTarget(cardId, player, imperials231.map(u => u.playId));
    }
    case "SOR_245": { // Medal Ceremony — Give XP to each of up to 3 Rebel units that attacked this phase.
      const gs245 = game.currentGameState;
      const rebellsAttacked = gs245.roundState.unitsAttackedThisPhase
        .filter(a => a.fromPlayer === player && TraitContains(a.cardId, "Rebel", player, a.playId));
      if (rebellsAttacked.length === 0) return null;
      const pending245: GiveXpMultiplePending = {
        type: "give-xp-multiple",
        cardId,
        player,
        maxCount: 3,
        eligiblePlayIds: rebellsAttacked.map(a => a.playId),
        continuation: null,
      };
      return pending245;
    }
    case "SOR_125": // Prepare for Takeoff — Search top 8 for up to 2 Vehicle units, reveal and draw.
    case "JTL_128": // Prepare for Takeoff (JTL reprint)
      return searchDeck(cardId, player, 8, "draw", { filter: { type: "Unit", trait: "Vehicle" }, maxChoices: 2 });
    case "SOR_126": // Resupply — "Put this event into play as a resource."
    case "TWI_127": { // Resupply (TWI reprint)
      const gs126 = game.currentGameState;
      const pState126 = player === 1 ? gs126.player1 : gs126.player2;
      const discardIdx126 = pState126.discard.findIndex(d => d.cardId === cardId);
      if (discardIdx126 >= 0) {
        const discarded = pState126.discard.splice(discardIdx126, 1)[0];
        pState126.resources.push({
          cardId: discarded.cardId,
          playId: discarded.playId,
          owner: player,
          controller: player,
          ready: false,
          stolen: false,
        });
        game.gameLog.push(`${CardTitle(cardId)} entered play as an exhausted resource.`);
      }
      return null;
    }
    case "SOR_127": // Strike True — "A friendly unit deals damage equal to its power to an enemy unit."
      return chooseFriendlyForPowerDamage(cardId, player);
    case "LAW_168": // Haymaker — "Give an Experience token to a friendly unit. That unit deals damage equal to its power to an enemy unit in the same arena."
      return chooseFriendlyForPowerDamage(cardId, player);
    case "LAW_170": { // Double-Cross — "Choose a friendly non-leader unit and an enemy non-leader
                      // unit. Exchange control of those units. The player who takes control of the
                      // lower-cost unit creates Credit tokens equal to the difference in cost."
      const opponent170: PlayerId = player === 1 ? 2 : 1;
      const friendly170 = GetUnitsForPlayer(player).filter(u => !Unit.FromInterface(u).IsLeader());
      const enemy170 = GetUnitsForPlayer(opponent170).filter(u => !Unit.FromInterface(u).IsLeader());
      if (friendly170.length === 0 || enemy170.length === 0) return null; // needs one of each
      // Step 1 picks the friendly unit; its continuation picks the enemy unit.
      return mandatoryTarget("LAW_170_friendly", player, friendly170.map(u => u.playId));
    }
    case "LAW_040": { // Taramyn Barcona (Eyes Front!) — "When Played: You may defeat a Credit token
                      // (belonging to any player). If you do, give an Experience token to this unit
                      // and another friendly unit." Only players who actually hold a Credit are offered.
      if (!playId) return null;
      const options040 = ([1, 2] as PlayerId[])
        .filter(p => (GetPlayer(game.currentGameState, p).supplemental.creditTokens ?? 0) > 0)
        .map(p => ({ id: `p${p}`, label: p === player ? "Defeat one of your Credit tokens" : "Defeat one of your opponent's Credit tokens" }));
      if (options040.length === 0) return null;
      options040.push({ id: "none", label: "Don't defeat a Credit token" });
      return { type: "choose-one", cardId: "LAW_040_credit", player, options: options040, data: { taramynPlayId: playId }, continuation: null } satisfies ChooseOnePending;
    }
    case "LAW_041": { // Nothing Left to Fear — "Choose a friendly unit and give it +2/+2 for this phase.
                      // Then, you may defeat a non-leader unit with power equal to or less than the chosen unit."
      const friendly041 = GetUnitsForPlayer(player);
      if (friendly041.length === 0) return null;
      return mandatoryUnitTarget("LAW_041_buff", player, friendly041.map(u => u.playId));
    }
    case "LAW_043": { // Shadow Cloaking — "Ready a unit and give a Shield token to it."
      const units043 = AllUnits();
      if (units043.length === 0) return null;
      return mandatoryUnitTarget("LAW_043", player, units043.map(u => u.playId));
    }
    case "LAW_065": { // 4-LOM (Devious) — "When Played: You may attack with a friendly Bounty Hunter unit,
                      // even if it's exhausted. It can't attack bases for this attack." He is a Bounty
                      // Hunter himself, so the list is never empty while he is in play.
      const hunters065 = GetUnitsForPlayer(player).filter(u =>
        CanUnitAttack(u) && TraitContains(u.cardId, "Bounty Hunter", u.controller, u.playId));
      if (hunters065.length === 0) return null;
      return optionalTarget("LAW_065", player, hunters065.map(u => u.playId),
        "Attack with a friendly Bounty Hunter (even if exhausted, not a base)?", { yesLabel: "Attack" });
    }
    case "LAW_067": { // Jyn Erso (Take the Next Chance) — "Either give an Experience token to a unit or exhaust a unit."
      if (AllUnits().length === 0) return null;
      return {
        type: "choose-one",
        cardId: "LAW_067_mode",
        player,
        options: [{ id: "xp", label: "Give an Experience token to a unit" }, { id: "exhaust", label: "Exhaust a unit" }],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "LAW_069": { // The Ghost (Home of the Spectres) — "You may give an Experience token and a Shield
                      // token to a unit. If you control a Vigilance or Aggression unit, you may give them
                      // to each of up to 2 units instead." The second unit is offered after the first.
      const units069 = AllUnits();
      if (units069.length === 0) return null;
      const two069 = PlayerHasUnitWithAspectInPlay(player, "Vigilance") || PlayerHasUnitWithAspectInPlay(player, "Aggression");
      return optionalTarget(two069 ? "LAW_069_2a" : "LAW_069_1", player, units069.map(u => u.playId),
        two069 ? "Give an Experience token and a Shield token to each of up to 2 units?"
               : "Give an Experience token and a Shield token to a unit?", { yesLabel: "Give tokens" });
    }
    case "LAW_080": { // Luke Skywalker (Profit or Be Destroyed) — "An opponent chooses one: They create a
                      // Credit token. Ready this unit. / You may deal 5 damage to a unit." The OPPONENT answers.
      if (!playId) return null;
      return {
        type: "choose-one",
        cardId: "LAW_080",
        player: player === 1 ? 2 : 1,
        options: [
          { id: "credit", label: "You create a Credit token; their unit readies" },
          { id: "damage", label: "They may deal 5 damage to a unit" },
        ],
        data: { lukePlayId: playId, lukeController: player },
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "LAW_085": { // You Hold This — "Choose a friendly non-leader unit. An opponent takes control of it.
                      // If they do, deal 4 damage to another unit in the same arena."
      const friendly085 = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      if (friendly085.length === 0) return null;
      return mandatoryUnitTarget("LAW_085", player, friendly085.map(u => u.playId));
    }
    case "LAW_089": { // Kanan Jarrus (Spectre One) — "You may return a non-leader unit that costs 2 or less to
                      // its owner's hand. If you control a Command or Aggression unit, you may return a
                      // non-leader unit that costs 4 or less instead."
      const limit089 = (PlayerHasUnitWithAspectInPlay(player, "Command") || PlayerHasUnitWithAspectInPlay(player, "Aggression")) ? 4 : 2;
      const returnable089 = bounceableUnits(player).filter(u => (CardCost(u.cardId) ?? 0) <= limit089);
      if (returnable089.length === 0) return null;
      return optionalTarget("LAW_089", player, returnable089.map(u => u.playId),
        `Return a non-leader unit that costs ${limit089} or less to its owner's hand?`, { yesLabel: "Return" });
    }
    case "LAW_091": { // Val (It's Been a Ride, Babe) — "When Played: Give a Shield token to another friendly unit."
      const others091 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others091.length === 0) return null;
      return mandatoryUnitTarget("LAW_091_wp", player, others091.map(u => u.playId));
    }
    case "LAW_092": { // Two-Faced Troig — "When Played: You may have an opponent take control of this unit.
                      // If you do, create 2 Credit tokens."
      if (!playId) return null;
      return {
        type: "ability-option",
        cardId: "LAW_092",
        player,
        sourcePlayId: playId,
        helperText: "Have the opponent take control of this unit to create 2 Credit tokens?",
        yesLabel: "Give it away",
        noLabel: "Keep it",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "LAW_093": { // Rio Durant (Beckett's Right Hands) — "When Played: You may return a non-leader unit that
                      // costs 3 or less to its owner's hand. Then, its owner may play it for free. It gains
                      // Shielded for this phase." The replay is offered to the OWNER, once it is in their hand.
      const returnable093 = bounceableUnits(player).filter(u => (CardCost(u.cardId) ?? 0) <= 3);
      if (returnable093.length === 0) return null;
      return optionalTarget("LAW_093", player, returnable093.map(u => u.playId),
        "Return a non-leader unit that costs 3 or less to its owner's hand?", { yesLabel: "Return" });
    }
    case "LAW_099": { // Governor's Shuttle — "When Played: Each player chooses a unit they control. Defeat those
                      // units." Mandatory; the player's own choice first, then the opponent's, then both fall.
      const mine099 = GetUnitsForPlayer(player);
      const theirs099 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (mine099.length > 0) return mandatoryUnitTarget("LAW_099_p1", player, mine099.map(u => u.playId));
      if (theirs099.length > 0) return mandatoryUnitTarget("LAW_099_p2", GetOtherPlayer(player), theirs099.map(u => u.playId));
      return null;
    }
    case "LAW_102": { // Choke on Aspirations — "Deal up to 5 damage to a friendly non-Vehicle unit. If it survives,
                      // heal damage from your base equal to the damage dealt this way."
      const targets102 = GetUnitsForPlayer(player).filter(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      if (targets102.length === 0) return null;
      return mandatoryUnitTarget("LAW_102", player, targets102.map(u => u.playId));
    }
    case "LAW_106": { // Defiant Scrapper — "When Played: You may defeat an enemy Credit token."
      const foe106 = GetOtherPlayer(player);
      if ((GetPlayer(game.currentGameState, foe106).supplemental.creditTokens ?? 0) === 0) return null;
      return {
        type: "ability-option",
        cardId: "LAW_106",
        player,
        helperText: "Defeat an enemy Credit token?",
        yesLabel: "Defeat it",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "IC27_055": // reprint of LAW_130
    case "LAW_130": { // Betrayed Trust — "Choose an enemy unit. For this phase, that unit can't deal combat damage."
      const enemies130 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemies130.length === 0) return null;
      return mandatoryUnitTarget("LAW_130", player, enemies130.map(u => u.playId));
    }
    case "LAW_131": { // Incapacitate — "Give a unit –2/–2 for this phase."
      const units131 = AllUnits();
      if (units131.length === 0) return null;
      return mandatoryUnitTarget("LAW_131", player, units131.map(u => u.playId));
    }
    case "LAW_137": { // Ruthless Duo — "When Played: If you control another Villainy unit, you may deal 2 damage to a ground unit."
      if (!PlayerHasUnitWithAspectInPlay(player, "Villainy", true, playId)) return null;
      const ground137 = AllGroundUnits();
      if (ground137.length === 0) return null;
      return optionalTarget("LAW_137", player, ground137.map(u => u.playId), "Deal 2 damage to a ground unit?", { yesLabel: "Deal 2" });
    }
    case "LAW_144": { // Phantom (Spectre Shuttle) — "When Played: You may play a Heroism unit from your hand (paying
                      // its cost) and give an Experience token to it." Only affordable Heroism units are offered.
      const hand144 = GetHand(player);
      const eligible144 = hand144
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => CardType(c.cardId) === "Unit" && CardAspects(c.cardId).includes("Heroism")
          && spendableFor(game.currentGameState, player) >= playCost(game.currentGameState, player, c.cardId))
        .map(({ i }) => i);
      if (eligible144.length === 0) return null;
      return { type: "play-from-hand", cardId: "LAW_144", player, eligibleHandIndices: eligible144, optional: true } satisfies PlayFromHandPending;
    }
    case "LAW_148": // Smuggler's YT-2400 — "When Played: You may pay 1 resource. If you do, this unit gets +1/+1 for this phase."
      return optionalPayResource("LAW_148", player, "Pay 1 resource to give this unit +1/+1 for this phase?", { sourcePlayId: playId });
    case "LAW_178": return law178Offer(player, null);
    case "LAW_185": return law185Offer(player, playId, null);
    case "LAW_191": return law191Offer(player, null);
    case "LAW_195": return law195Offer(player, null);
    case "LAW_224": return law224Offer(player, null);
    case "LAW_113": // Shield Drive Outfitter — "When Played: You may pay 1 resource. If you do, give a
                    // Shield token to a unit." No offer when the resource can't be paid; the unit
                    // list is never empty, since the Outfitter itself is a legal target.
      return optionalPayResource("LAW_113", player,
        "Pay 1 resource to give a Shield token to a unit?", { sourcePlayId: playId });
    case "JTL_044": { // Echo Base Engineer — "When Played: You may give a Shield token to a damaged
                      // Vehicle unit." Either side's; nothing to offer without one.
      const damagedVehicles044 = AllUnits().filter(u =>
        u.damage > 0 && TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      if (damagedVehicles044.length === 0) return null;
      return optionalTarget("JTL_044", player, damagedVehicles044.map(u => u.playId),
        "Give a Shield token to a damaged Vehicle unit?", { yesLabel: "Give Shield" });
    }
    case "JTL_230": { // Electromagnetic Pulse — "Deal 2 damage to a Droid or Vehicle unit and exhaust it."
      const targets230 = AllUnits().filter(u =>
        TraitContains(u.cardId, "Droid", u.controller, u.playId) || TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      if (targets230.length === 0) return null;
      return mandatoryUnitTarget("JTL_230", player, targets230.map(u => u.playId));
    }
    case "JTL_235": { // Commandeer — "Take control of a non-leader Vehicle unit that costs 6 or less
                      // without a Pilot on it. If you do, ready it. At the start of the next regroup
                      // phase, return that unit to its owner's hand." A Pilot is any upgrade that
                      // can pilot — a Pilot unit played as one, or a leader attached as one.
      const pilotless235 = new Set([
        ...PilotlessVehiclePlayIds(game.currentGameState, player),
        ...PilotlessEnemyVehiclePlayIds(game.currentGameState, player),
      ]);
      const targets235 = AllUnits().filter(u =>
        pilotless235.has(u.playId) && !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 6);
      if (targets235.length === 0) return null;
      return mandatoryUnitTarget("JTL_235", player, targets235.map(u => u.playId));
    }
    case "JTL_218": // Guerilla Soldier — "When Played: Deal 3 indirect damage to a player. If a base is
                    // damaged this way, ready this unit." The player is chosen; the ready rides along
                    // on the indirect-damage pending so it fires only when a base actually took some.
      return {
        type: "choose-indirect-target",
        cardId: "JTL_218",
        sourcePlayer: player,
        totalDamage: 3,
        sourcePlayId: playId,
        readyUnitIfBaseDamaged: playId,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    case "JTL_116": // Dornean Gunship — "Deal indirect damage to a player equal to the number of Vehicle units you control."
      return {
        type: "choose-indirect-target",
        cardId: "JTL_116",
        sourcePlayer: player,
        totalDamage: GetUnitsForPlayer(player).filter(u => UnitTraits(u).includes("Vehicle")).length,
        sourcePlayId: playId,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    case "JTL_222": // Kimogila Heavy Fighter — "Deal 3 indirect damage to a player. Exhaust each unit damaged this way."
      return {
        type: "choose-indirect-target",
        cardId: "JTL_222",
        sourcePlayer: player,
        totalDamage: 3,
        sourcePlayId: playId,
        exhaustDamagedUnits: true,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    case "JTL_226": // Radiant VII (Ambassadors' Arrival) — "Deal 5 indirect damage to a player." (The –1/–0 aura is in unit.ts.)
      return {
        type: "choose-indirect-target",
        cardId: "JTL_226",
        sourcePlayer: player,
        totalDamage: 5,
        sourcePlayId: playId,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    case "LAW_140": { // Intimidator (Citadel Overwatch) — "Return any number of friendly resources to their owners' hands.
                      // For each resource returned this way, create a Credit token." Offered one resource at a time
                      // (the effect offers the next), so the player stops whenever they like.
      const resources140 = GetPlayer(game.currentGameState, player).resources;
      if (resources140.length === 0) return null;
      return optionalTarget("LAW_140", player, resources140.map(r => r.playId),
        "Return a friendly resource to its owner's hand? (You create a Credit token for each.)", { yesLabel: "Return", noLabel: "Done" });
    }
    case "LAW_066": { // Tear This Ship Apart (Event) — "Look at all of an opponent's resources. You may play 1 of those
                      // cards for free." Each resource is named in the prompt (that is the "look"); "none" declines.
      const foe066 = GetOtherPlayer(player);
      const theirs066 = GetPlayer(game.currentGameState, foe066).resources;
      if (theirs066.length === 0) return null;
      return {
        type: "choose-one",
        cardId: "LAW_066",
        player,
        options: [
          ...theirs066.map(r => ({ id: r.playId, label: `Play ${CardTitle(r.cardId)} for free` })),
          { id: "none", label: "Don't play any of them" },
        ],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "JTL_195": { // Cat and Mouse (Event) — "Exhaust an enemy unit. If you do, ready a friendly unit…" Step 1: the enemy unit.
      const foes195 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (foes195.length === 0) return null;
      return mandatoryTarget("JTL_195", player, foes195.map(u => u.playId));
    }
    case "JTL_228": { // Barrel Roll (Event) — "Attack with a space unit. After completing this attack, you may exhaust a space unit."
      const spaceAttackers228 = GetUnitsForPlayer(player, true)
        .filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Space" && CanUnitAttack(u));
      if (spaceAttackers228.length === 0) return null;
      return mandatoryTarget("JTL_228", player, spaceAttackers228.map(u => u.playId));
    }
    case "JTL_233": { // Sweep the Area (Event) — "Return up to 2 non-leader units in the same arena with a combined cost 3 or less
                      // to their owners' hands." An enemy unit that can't be returned by enemy abilities is left out.
      const eligible233 = AllUnits().filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 3
        && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
      if (eligible233.length === 0) return null;
      return {
        type: "budget-select",
        cardId: "JTL_233",
        player,
        eligiblePlayIds: eligible233.map(u => u.playId),
        maxCount: 2,
        maxTotalCost: 3,
        sameArena: true,
        continuation: null,
      } satisfies BudgetSelectPending;
    }
    case "JTL_074": // Close the Shield Gate (Event) — "Choose a base." Either side's.
      return mandatoryTarget("JTL_074", player, [BaseTargetId(1), BaseTargetId(2)]);
    case "HMW_218": { // New Tactics (Event) — "Choose a non-leader unit. Its owner puts it on the top or bottom of their deck."
      const targets218 = AllUnits().filter(u => !IsLeaderUnit(u) && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
      if (targets218.length === 0) return null;
      return mandatoryTarget("HMW_218", player, targets218.map(u => u.playId));
    }
    case "LAW_103": { // Display Piece (Event) — "Defeat an enemy non-leader unit." One that can't be defeated by enemy abilities is left out.
      const targets103 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyDefeat(u));
      if (targets103.length === 0) return null;
      return mandatoryTarget("LAW_103", player, targets103.map(u => u.playId));
    }
    case "LAW_157": { // Target Tagger — "You may attack with a unit. If it's a Bounty Hunter, it gets +2/+0 for this attack."
      const attackers157 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers157.length === 0) return null;
      return optionalTarget("LAW_157", player, attackers157.map(u => u.playId), "Attack with a unit?", { yesLabel: "Attack" });
    }
    case "LAW_096": { // Rhydonium Detonation (Event) — "Each player may return a non-leader unit to its owner's hand. Then, defeat
                      // all non-leader units." Each player decides about a unit THEY control, the caster first. The LAST
                      // prompt (`LAW_096_last`) carries the wipe, whichever way it is answered.
      const deciders096 = ([player, GetOtherPlayer(player)] as PlayerId[])
        .filter(p => GetUnitsForPlayer(p).some(u => !IsLeaderUnit(u)));
      if (deciders096.length === 0) return null;
      let chain096: PendingResolution | null = null;
      for (let i = deciders096.length - 1; i >= 0; i--) {
        const p = deciders096[i];
        chain096 = optionalTarget(i === deciders096.length - 1 ? "LAW_096_last" : "LAW_096", p,
          GetUnitsForPlayer(p).filter(u => !IsLeaderUnit(u)).map(u => u.playId),
          "Return a non-leader unit you control to its owner's hand?", { yesLabel: "Return", noLabel: "Skip", continuation: chain096 });
      }
      return chain096;
    }
    case "JTL_127": { // Lightspeed Assault (Event) — step 1: the friendly space unit to defeat. The enemy half follows
                      // from the effect, because it needs the sacrificed unit's power (read before it dies).
      const sacrifice127 = GetUnitsForPlayer(player).filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Space");
      if (sacrifice127.length === 0) return null;
      return mandatoryTarget("JTL_127", player, sacrifice127.map(u => u.playId));
    }
    case "JTL_240": // Fett's Firespray — the When Played half (On Attack lives in on-attack.ts).
      return {
        type: "choose-indirect-target",
        cardId: "JTL_240",
        sourcePlayer: player,
        totalDamage: PlayerControlsCardWithTitle(player, "Boba Fett") ? 2 : 1,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    case "JTL_239": { // TIE Dagger Vanguard — "When Played: You may deal 2 damage to a damaged unit."
      const damaged239 = AllUnits().filter(u => u.damage > 0);
      if (damaged239.length === 0) return null; // nothing damaged — no prompt
      return optionalTarget("JTL_239", player, damaged239.map(u => u.playId),
        "You may deal 2 damage to a damaged unit.", { yesLabel: "Deal 2" });
    }
    case "LAW_035": { // Ezra Bridger (Spectre Six) — "When Played: You may heal 2 damage from a unit. If
                      // you control a Aggression or Cunning unit, you may heal 4 damage instead."
      const damaged035 = AllUnits().filter(u => u.damage > 0);
      if (damaged035.length === 0) return null;
      const amount035 = (PlayerHasUnitWithAspectInPlay(player, "Aggression") || PlayerHasUnitWithAspectInPlay(player, "Cunning")) ? 4 : 2;
      return optionalTarget("LAW_035", player, damaged035.map(u => u.playId),
        `You may heal ${amount035} damage from a unit.`, { yesLabel: `Heal ${amount035}` });
    }
    case "LAW_039": { // Latts Razzi (Deadly Whipmaster) — "When Played: Give a Shield token or an
                      // Experience token to this unit. Then, she deals damage equal to her power to
                      // an enemy ground unit." The token is given on the choice, so her power then
                      // includes an Experience token; the damage step is built there.
      if (!playId) return null;
      return {
        type: "choose-one",
        cardId: "LAW_039_token",
        player,
        options: [
          { id: "shield", label: "Give a Shield token to this unit" },
          { id: "experience", label: "Give an Experience token to this unit" },
        ],
        data: { lattsPlayId: playId },
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "JTL_143": { // Devastator — "When Played: Deal 4 indirect damage to each opponent."
      const opponent143: PlayerId = player === 1 ? 2 : 1;
      return buildIndirectDamage("JTL_143", player, opponent143, 4, null);
    }
    case "SHD_213": { // DJ (Blatant Thief) — "When played using Smuggle: Take control of an enemy
                      // resource." The smuggle-only condition is enforced upstream in
                      // queueUnitEntryTriggers; by here the play is known to have used Smuggle.
      const game213 = GetGame();
      if (!game213) return null;
      const enemyResources = GetPlayer(game213.currentGameState, GetOtherPlayer(player)).resources;
      if (enemyResources.length === 0) return null; // nothing to take
      return {
        type: "ability-target",
        cardId: "SHD_213",
        player,
        sourcePlayId: playId, // DJ himself — the return is keyed to him leaving play
        fromPlayIds: enemyResources.map(r => r.playId),
        continuation: null,
      } satisfies AbilityTargetPending;
    }
    case "SHD_099": { // Echo (Restored) — "When Played: You may discard a card from your hand.
                      // Give 2 Experience tokens to a unit in play with the same name as the
                      // discarded card." The name is only known after the discard, so the
                      // follow-up is built by the discard handler.
      if (GetHand(player).length === 0) return null;
      return {
        type: "ability-option",
        cardId: "SHD_099",
        player,
        helperText: "Discard a card to give 2 Experience tokens to a same-named unit?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: {
          type: "discard-from-hand",
          targetPlayer: player,
          count: 1,
          thenXpSameNameFor: "SHD_099",
          continuation: null,
        } satisfies DiscardFromHandPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SHD_102": { // The Marauder — "When Played: Choose a card in your discard pile. Put it
                      // into play as a resource if it shares a name with a unit you control."
                      // Any discard card may be chosen; the name check happens on resolution.
      const game102 = GetGame();
      if (!game102) return null;
      const discard102 = GetPlayer(game102.currentGameState, player).discard;
      if (discard102.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "SHD_102",
        player,
        maxCount: 1,
        eligiblePlayIds: discard102.map(d => d.playId),
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "SHD_105": { // Spark of Hope — "Choose a unit in your discard pile. If it was defeated
                      // this phase, put it into play as a resource."
      const game105 = GetGame();
      if (!game105) return null;
      const units105 = GetPlayer(game105.currentGameState, player).discard
        .filter(d => CardType(d.cardId) === "Unit");
      if (units105.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "SHD_105",
        player,
        maxCount: 1,
        eligiblePlayIds: units105.map(d => d.playId),
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "JTL_051": { // Red Squadron X-Wing — "When Played: You may deal 2 damage to this unit.
                      // If you do, draw a card."
      return {
        type: "ability-option",
        cardId: "JTL_051",
        player,
        sourcePlayId: playId, // the X-Wing takes the damage itself
        helperText: "Deal 2 damage to this unit to draw a card?",
        yesLabel: "Deal 2 & draw",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "LOF_048": { // Itinerant Warrior — "When Played: You may use the Force (lose your Force
                      // token). If you do, heal 3 damage from a base."
      if (!HasTheForce(player)) return null; // no token → nothing to spend, no prompt
      return {
        type: "ability-option",
        cardId: "LOF_048",
        player,
        helperText: "Use the Force to heal 3 damage from a base?",
        yesLabel: "Use the Force",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "LOF_048",
          player,
          fromPlayIds: [],
          fromZones: ["Base"],
          continuation: null,
        },
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "LOF_035": { // Talzin's Assassin — "When Played: You may use the Force (lose your Force
                      // token). If you do, give a unit –3/–3 for this phase."
      if (!HasTheForce(player)) return null; // no token → nothing to spend, no prompt
      if (AllUnits().length === 0) return null;
      return {
        type: "ability-option",
        cardId: "LOF_035",
        player,
        helperText: "Use the Force to give a unit –3/–3 for this phase?",
        yesLabel: "Use the Force",
        noLabel: "Skip",
        onYes: null, // the Force is spent in the Yes handler, which then offers the targets
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SEC_179": { // Aggressive Negotiations (Event) — "Attack with a unit. For this attack, it
                      // gets +1/+0 for each card in your hand."
      const attackers179 = GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u));
      if (attackers179.length === 0) return null;
      return mandatoryTarget("SEC_179", player, attackers179.map(u => u.playId));
    }
    case "LAW_208": { // Collateral Damage (Event) — "Deal 2 damage to a unit. Then, deal 2 damage
                      // to a base or another unit in the same arena."
      const allUnits208 = AllUnits();
      if (allUnits208.length === 0) return null;
      return mandatoryTarget("LAW_208", player, allUnits208.map(u => u.playId));
    }
    case "SEC_180": { // Let's Call It War (Event) — "Deal 3 damage to a unit. Then, if you have the
                      // initiative, you may deal 2 damage to another unit in the same arena."
      const allUnits180 = AllUnits();
      if (allUnits180.length === 0) return null;
      return mandatoryTarget("SEC_180", player, allUnits180.map(u => u.playId));
    }
    case "LAW_206": { // That's a Rock (Event) — "Deal 1 damage to a unit." The discard reaction
                      // fires from the discard chokepoint, not from playing the event.
      const allUnits206 = AllUnits();
      if (allUnits206.length === 0) return null;
      return mandatoryTarget("LAW_206", player, allUnits206.map(u => u.playId));
    }
    case "LAW_183": { // B-Wing Skirmisher — "When Played: Deal 1 damage to each of up to 2 space units."
      const space183 = AllSpaceUnits();
      if (space183.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "LAW_183",
        player,
        fromPlayIds: space183.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 2,
        continuation: null,
      };
    }
    case "SEC_152": { // Strike Force X-Wing — "When Played: You may deal 2 damage to a ready unit."
      const ready152 = AllUnits().filter(u => u.ready);
      if (ready152.length === 0) return null;
      return optionalTarget(
        "SEC_152",
        player,
        ready152.map(u => u.playId),
        "Deal 2 damage to a ready unit?",
        { yesLabel: "Deal 2", sourcePlayId: playId },
      );
    }
    case "LOF_149": { // Mace Windu (Leaping into Action) — "When Played: You may use the Force
                      // (lose your Force token). If you do, deal 4 damage to a unit."
      if (!HasTheForce(player)) return null; // no token → nothing to spend, no prompt
      if (AllUnits().length === 0) return null;
      return {
        type: "ability-option",
        cardId: "LOF_149",
        player,
        helperText: "Use the Force to deal 4 damage to a unit?",
        yesLabel: "Use the Force",
        noLabel: "Skip",
        onYes: null, // the Force is spent in the Yes handler, which then offers the targets
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "TWI_109": { // 501st Liberator — "When Played: If you control another Republic unit, you
                      // may heal 3 damage from a base." Either base is a legal choice.
      if (!PlayerHasUnitWithTraitInPlay(player, "Republic", true, playId)) return null;
      return {
        type: "ability-option",
        cardId: "TWI_109",
        player,
        helperText: "Heal 3 damage from a base?",
        yesLabel: "Heal 3",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "TWI_109",
          player,
          fromPlayIds: [],
          fromZones: ["Base"],
          continuation: null,
        },
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "LAW_078": { // Sabine Wren (Spectre Five) — "When Played: You may defeat a non-unique
                      // upgrade. If you control a Vigilance or Command unit, you may defeat an
                      // upgrade instead." The condition only WIDENS the legal targets.
      const anyUpgrade078 = PlayerHasUnitWithAspectInPlay(player, "Vigilance")
        || PlayerHasUnitWithAspectInPlay(player, "Command");
      const eligible078 = DefeatableUpgradePlayIds(player).filter(playId => {
        if (anyUpgrade078) return true;
        const upgrade = FindUpgradeByPlayId(playId);
        return !!upgrade && !CardIsUnique(upgrade.cardId);
      });
      if (eligible078.length === 0) return null;
      return optionalTarget(cardId, player, eligible078,
        anyUpgrade078 ? "You may defeat an upgrade." : "You may defeat a non-unique upgrade.", {
          yesLabel: "Defeat an upgrade",
          noLabel: "Skip",
        });
    }
    case "JTL_100": { // Poe Dameron (One Hell of a Pilot) — "When played as a unit: Create an X-Wing
                      // token. You may attach this unit as an upgrade to a friendly Vehicle unit
                      // without a Pilot on it." Only reached on the unit path: playing him as a
                      // Pilot never puts a unit into play, so this trigger never fires there.
      const game100 = GetGame();
      if (!game100) return null;
      // The X-Wing must exist before the attach choice (it's a legal Vehicle to attach to), so it
      // is made here — but once per play: a unit's When Played runs twice when it also has Ambush
      // (a preview, then the real run), and the second pass must not make a second X-Wing.
      const made100 = !!playId && game100.currentGameState.currentEffects.some(
        e => e.cardId === "JTL_100_xwing" && e.targetPlayId === playId);
      if (!made100) {
        if (playId) game100.currentGameState.currentEffects.push({ cardId: "JTL_100_xwing", duration: "Phase", affectedPlayer: player, targetPlayId: playId });
        CreateXWing(game100.currentGameState, player, game100.gameLog, "JTL_100");
      }
      if (!playId) return null;
      const vehicles100 = PilotlessVehiclePlayIds(game100.currentGameState, player, playId);
      if (vehicles100.length === 0) return null;
      // Hand-built rather than optionalTarget(): the target step needs sourcePlayId (which Poe
      // to attach), and optionalTarget only puts sourcePlayId on the option, not on its onYes.
      return {
        type: "ability-option",
        cardId: "JTL_100",
        player,
        sourcePlayId: playId,
        helperText: "Attach Poe Dameron as an upgrade to a friendly Vehicle without a Pilot?",
        yesLabel: "Attach as Pilot",
        noLabel: "Stay as a unit",
        onYes: {
          type: "ability-target",
          cardId: "JTL_100",
          player,
          sourcePlayId: playId,
          fromPlayIds: vehicles100,
          continuation: null,
        } satisfies AbilityTargetPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "JTL_213": { // Sidon Ithano — "When played as a unit: You may attach this unit as an upgrade
                      // to an enemy Vehicle unit without a Pilot on it." His upgrade side is -2/-2,
                      // so this is a debuff stapled to an enemy ship rather than a buff to a friendly
                      // one — the mirror of Poe JTL_100, enemy side, and with no take-control clause
                      // (unlike JTL_083, the ship stays its owner's).
      const game213 = GetGame();
      if (!game213 || !playId) return null;
      const vehicles213 = PilotlessEnemyVehiclePlayIds(game213.currentGameState, player);
      if (vehicles213.length === 0) return null;
      // Hand-built rather than optionalTarget(): the target step needs sourcePlayId (which Sidon to
      // attach), and optionalTarget only puts sourcePlayId on the option, not on its onYes.
      return {
        type: "ability-option",
        cardId: "JTL_213",
        player,
        sourcePlayId: playId,
        helperText: "Attach Sidon Ithano as an upgrade to an enemy Vehicle without a Pilot?",
        yesLabel: "Attach as Pilot",
        noLabel: "Stay as a unit",
        onYes: {
          type: "ability-target",
          cardId: "JTL_213",
          player,
          sourcePlayId: playId,
          fromPlayIds: vehicles213,
          continuation: null,
        } satisfies AbilityTargetPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SHD_120": { // Discerning Veteran — "When Played: This unit captures an enemy non-leader
                      // ground unit." The captor is fixed (itself), so only the victim is chosen.
      const gs120 = game.currentGameState;
      // No captor, no capture: the Veteran may already be out of play when this resolves (a SEC_018
      // DJ play captures it before its When Played does).
      if (!GetUnitByPlayId(gs120, playId ?? "")) return null;
      const enemy120 = GetUnitsForPlayer(GetOtherPlayer(player))
        .filter(u => UnitArenaOf(gs120, u.playId) === "Ground"
          && !IsLeaderUnit(u)
          && !UnitImmuneToEnemyCapture(u));
      if (enemy120.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        sourcePlayId: playId, // the Veteran is the captor
        fromPlayIds: enemy120.map(u => u.playId),
        continuation: null,
      } satisfies AbilityTargetPending;
    }
    case "SEC_193": { // Grand Admiral Thrawn (Grand Schemer) — "When Played: An opponent may choose
                      // a non-leader unit they control. If they do, this unit captures that unit.
                      // If they don't, ready this unit." The choice belongs to the OPPONENT.
      const opponent193 = player === 1 ? 2 : 1;
      const theirUnits193 = GetUnitsForPlayer(opponent193).filter(u => !IsLeaderUnit(u));
      if (theirUnits193.length === 0) {
        // They can't choose, so they didn't — ready Thrawn straight away.
        ReadyUnitByPlayId(playId, player, "SEC_193");
        return null;
      }
      return {
        type: "ability-option",
        cardId: "SEC_193",
        player: opponent193, // the opponent answers
        sourcePlayId: playId, // Thrawn, the captor
        helperText: `Choose a non-leader unit for ${CardTitle("SEC_193")} to capture? (If you don't, it readies.)`,
        yesLabel: "Give up a unit",
        noLabel: "Ready Thrawn instead",
        onYes: {
          type: "ability-target",
          cardId: "SEC_193",
          player: opponent193,
          sourcePlayId: playId,
          fromPlayIds: theirUnits193.map(u => u.playId),
          continuation: null,
        } satisfies AbilityTargetPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SEC_163": { // Outer Rim Constable — "When Played: You may defeat an upgrade."
      const upgrades163 = DefeatableUpgradePlayIds(player);
      if (upgrades163.length === 0) return null;
      return optionalTarget(cardId, player, upgrades163, "You may defeat an upgrade.", {
        yesLabel: "Defeat an upgrade",
        noLabel: "Skip",
      });
    }
    case "JTL_176": { // Shoot Down — "Deal 3 damage to a space unit. If that unit is defeated this
                      // way, you may deal 2 damage to a base." Either side.
      const space176 = AllSpaceUnits();
      if (space176.length === 0) return null;
      return mandatoryTarget(cardId, player, space176.map(u => u.playId));
    }
    case "JTL_174": { // Hotshot Maneuver — "Choose a friendly unit. For each of its 'On Attack'
                      // abilities, deal 2 damage to a different enemy unit. Then, attack with the
                      // chosen unit." Any friendly unit — an exhausted one still deals the damage.
      const friendly174 = GetUnitsForPlayer(player);
      if (friendly174.length === 0) return null;
      return mandatoryTarget(cardId, player, friendly174.map(u => u.playId));
    }
    case "JTL_175": { // System Shock — "Defeat a non-leader upgrade attached to a unit. If you do,
                      // deal 1 damage to that unit." Tokens count; a leader Pilot doesn't.
      const upgrades175 = DefeatableUpgradePlayIds(player, { unitsOnly: true }).filter(id => {
        const upg = FindUpgradeByPlayId(id);
        return upg !== null && !CardIsLeader(upg.cardId);
      });
      if (upgrades175.length === 0) return null;
      return mandatoryTarget(cardId, player, upgrades175);
    }
    case "SOR_251": { // Confiscate — "Defeat an upgrade."
      // Upgrades immune to enemy abilities (Luke JTL_012 as a Pilot) aren't legal targets.
      const allUpgradePlayIds251 = DefeatableUpgradePlayIds(player);
      if (allUpgradePlayIds251.length === 0) return null;
      return mandatoryTarget(cardId, player, allUpgradePlayIds251);
    }
    case "SOR_139": { // Force Choke — Deal 5 damage to a non-Vehicle unit; that controller draws a card.
      const eligible139 = AllUnits().filter(u => !UnitTraits(u).includes("Vehicle"));
      if (eligible139.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible139.map(u => u.playId));
    }
    case "SOR_077": { // Takedown — "Defeat a unit with 5 or less remaining HP."
      const eligible077 = AllUnits().filter(u => Unit.FromInterface(u).CurrentHP() <= 5);
      if (eligible077.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible077.map(u => u.playId));
    }
    case "HMW_043": { // Darth Vader (Any Methods Necessary) — "Search the top 8 cards of your deck
                      // for UP TO 2 units that each cost 4 OR LESS, play them FOR FREE, and deal 2
                      // damage to each of them." The damage is applied by the search's play path,
                      // which knows which units actually entered.
      return searchDeck(cardId, player, 8, "play", {
        filter: { type: "Unit", maxCost: 4 },
        maxChoices: 2,
        costModifier: "free",
      });
    }
    case "HMW_051": { // Third Sister — step 1 of the alternating chain. Each step is optional and
                      // the ACTING PLAYER follows the unit that was just hit, so every step is
                      // rebuilt by its predecessor rather than chained up front.
      return buildThirdSisterStep(player, 2);
    }
    case "HMW_054": { // Seismic Detonation — "Choose an arena. At the start of the next regroup
                      // phase, deal 3 damage to each enemy unit in that arena." Delayed, so the
                      // chosen arena rides on an UntilStartOfRegroup effect rather than resolving
                      // now; the regroup drain applies it.
      return {
        type: "choose-one",
        cardId: "HMW_054",
        player,
        options: [
          { id: "Ground", label: "Ground arena" },
          { id: "Space", label: "Space arena" },
        ],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "HMW_114": { // Breach — step 1: which friendly unit deals the damage.
      return chooseFriendlyForPowerDamage("HMW_114", player);
    }
    case "HMW_099": { // Always a Bigger Fish — step 1: which friendly CREATURE is defeated.
                      // "If you do" hangs off the defeat, so the free play is built once the
                      // victim is known: its cost sets the ceiling for what may replace it.
      const creatures099 = GetUnitsForPlayer(player).filter(x =>
        TraitContains(x.cardId, "Creature", player, x.playId));
      if (creatures099.length === 0) return null;
      return mandatoryTarget("HMW_099", player, creatures099.map(x => x.playId));
    }
    case "HMW_110": { // Emperor Palpatine (Consolidating Power) — "You may take control of an enemy
                      // NON-LEADER unit that costs 3 OR LESS. If you do, give 2 Weakness tokens."
      const stealable110 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(x =>
        !Unit.FromInterface(x).IsLeader()
        && (CardCost(x.cardId) ?? 0) <= 3);
      if (stealable110.length === 0) return null;
      return optionalTarget("HMW_110", player, stealable110.map(x => x.playId),
        "Take control of an enemy non-leader unit that costs 3 or less?", { yesLabel: "Take control" });
    }
    case "HMW_050": { // Low Altitude Combat — "Move a space unit to the ground arena." Any space
                      // unit, either player's: moving an enemy ship down into reach is a real play.
      const space050 = [...AllSpaceUnits()];
      if (space050.length === 0) return null;
      return mandatoryTarget(cardId, player, space050.map(u => u.playId));
    }
    case "HMW_063": { // Rho Medical Shuttle — "When Played/On Attack: You may heal 1 damage from
                      // ANOTHER unit or base." The shuttle itself is excluded; both bases are not.
                      // (The On Attack half shares the apply handler, via HMW_063_OA.)
      const targets063 = [
        ...AllUnits().filter(x => x.playId !== playId).map(x => x.playId),
        "player1.base",
        "player2.base",
      ];
      return optionalTarget("HMW_063", player, targets063,
        "Heal 1 damage from another unit or base?", { yesLabel: "Heal" });
    }
    case "HMW_202": { // Inferno Squad — "When Played/When Defeated: You may deal 1 damage to a unit
                      // and give a Weakness token to it." Any unit, itself included. The When
                      // Defeated half is in when-defeated.ts.
      const units202 = AllUnits();
      if (units202.length === 0) return null;
      return optionalTarget("HMW_202", player, units202.map(u => u.playId),
        "Deal 1 damage to a unit and give it a Weakness token?", { yesLabel: "Deal 1 + Weakness" });
    }
    case "JTL_199": { // Blade Squadron B-Wing — "If another player controls 3 or more exhausted units,
                      // give a Shield token to a unit." Any unit (itself included); mandatory.
      const exhausted199 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !u.ready).length;
      if (exhausted199 < 3) return null;
      return mandatoryTarget("JTL_199", player, AllUnits().map(u => u.playId));
    }
    case "HMW_072": { // Grand Army Marine — "When Played: Give a Shield token to a friendly Gungan
                      // unit." Mandatory, and she is already in play, so she is a legal target.
      const gungans072 = GetUnitsForPlayer(player)
        .filter(u => TraitContains(u.cardId, "Gungan", u.controller, u.playId));
      if (gungans072.length === 0) return null;
      return mandatoryTarget("HMW_072", player, gungans072.map(u => u.playId));
    }
    case "HMW_105": { // Nute Gunray (Perfectly Legal) — "Each friendly unit (including this one) deals
                      // 1 damage to a different enemy unit." Pure construction (a unit's When Played
                      // is previewed too); the damage lands one prompt at a time in dispatch.
      return buildNuteGunrayStep(player, GetUnitsForPlayer(player).map(u => u.playId), [], null);
    }
    case "HMW_250": { // Imperial Cavalry — "Create a Beast token and deal 1 damage to an enemy unit."
                      // The Beast is made once per play (a unit's When Played can run twice), then
                      // the damage prompt is built; the damage lands in dispatch.
      const game250 = GetGame();
      if (!game250 || !playId) return null;
      const made250 = game250.currentGameState.currentEffects.some(
        e => e.cardId === "HMW_250_beast" && e.targetPlayId === playId);
      if (!made250) {
        game250.currentGameState.currentEffects.push({ cardId: "HMW_250_beast", duration: "Phase", affectedPlayer: player, targetPlayId: playId });
        CreateBeast(game250.currentGameState, player, game250.gameLog, "HMW_250");
      }
      const enemies250 = GetUnitsForPlayer(GetOtherPlayer(player));
      if (enemies250.length === 0) return null;
      return mandatoryTarget("HMW_250", player, enemies250.map(u => u.playId));
    }
    case "HMW_249": { // Frenzied Tri-Fighters — "You may defeat an upgrade that costs 3 or less." A
                      // token upgrade has no cost, so it qualifies.
      const eligible249 = DefeatableUpgradePlayIds(player).filter(id => {
        const upgrade = FindUpgradeByPlayId(id);
        return !!upgrade && (CardCost(upgrade.cardId) ?? 0) <= 3;
      });
      if (eligible249.length === 0) return null;
      return optionalTarget(cardId, player, eligible249, "Defeat an upgrade that costs 3 or less?", { yesLabel: "Defeat", sourcePlayId: playId });
    }
    case "HMW_270": { // Wild Space Wanderer — "You may defeat an upgrade on a base." Either base.
      const gs270 = GetGame()?.currentGameState;
      if (!gs270) return null;
      const onBases270 = DefeatableUpgradePlayIds(player).filter(id => BaseUpgradeHolder(gs270, id) !== null);
      if (onBases270.length === 0) return null;
      return optionalTarget(cardId, player, onBases270, "Defeat an upgrade on a base?", { yesLabel: "Defeat", sourcePlayId: playId });
    }
    case "IC27_019": { // Soulless One — "Choose an enemy ground unit." The –3/–0 is a Permanent effect
                       // on it, switched on only while a Soulless One is in play.
      const enemies019 = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => UnitArenaOf(GetGame()!.currentGameState, u.playId) === "Ground");
      if (enemies019.length === 0) return null;
      return mandatoryTarget("IC27_019", player, enemies019.map(u => u.playId));
    }
    case "HMW_261": { // Ben Kenobi — "When Played: You may exhaust a unit with 3 or less power." Current
                      // power, either side; he is 5, so never himself.
      const weak261 = AllUnits().filter(u => Unit.FromInterface(u).CurrentPower() <= 3);
      if (weak261.length === 0) return null;
      return optionalTarget(cardId, player, weak261.map(u => u.playId),
        "Exhaust a unit with 3 or less power?", { yesLabel: "Exhaust", sourcePlayId: playId });
    }
    case "HMW_255": { // C-3PO — two INDEPENDENT offers: +2/+2 to an Ewok, then +2/+2 to a Rebel.
      const rebels255 = AllUnits().filter(u => TraitContains(u.cardId, "Rebel", u.controller, u.playId));
      const rebelOffer = rebels255.length === 0 ? null
        : optionalTarget("HMW_255_rebel", player, rebels255.map(u => u.playId),
          "Give a Rebel unit +2/+2 for this phase?", { yesLabel: "Give +2/+2" });
      const ewoks255 = AllUnits().filter(u => TraitContains(u.cardId, "Ewok", u.controller, u.playId));
      if (ewoks255.length === 0) return rebelOffer;
      return optionalTarget("HMW_255_ewok", player, ewoks255.map(u => u.playId),
        "Give an Ewok unit +2/+2 for this phase?", { yesLabel: "Give +2/+2", continuation: rebelOffer });
    }
    case "HMW_267": { // Renew — "You may defeat a Condition upgrade. Heal 3 damage from your base."
                      // The heal is its own sentence, so it happens with or without the defeat. An
                      // event resolves once, so it is safe to heal here.
      const game267 = GetGame();
      if (game267) HealBaseForPlayer(game267.currentGameState, player, 3, game267.gameLog, cardId);
      const conditions267 = DefeatableUpgradePlayIds(player).filter(id => {
        const upgrade = FindUpgradeByPlayId(id);
        return !!upgrade && TraitContains(upgrade.cardId, "Condition", player);
      });
      if (conditions267.length === 0) return null;
      return optionalTarget(cardId, player, conditions267, "Defeat a Condition upgrade?", { yesLabel: "Defeat" });
    }
    case "HMW_266": { // Familiar Strategem — "Attack with a unit." The Trait bonus is read when it is chosen.
      const ready266 = GetUnitsForPlayer(player, true);
      if (ready266.length === 0) return null;
      return mandatoryTarget(cardId, player, ready266.map(u => u.playId));
    }
    case "HMW_262": // Mylaya Rider — Beast + heal 2: automatic, so it lives in resolveWhenPlayedTrigger.
      return null;
    case "HMW_173": { // Rebel Operation — "Draw 2 cards." (The cost reduction is in card-playability.)
      const game173 = GetGame();
      if (game173) DrawCardsForPlayer(game173.currentGameState, game173.gameLog, player, 2);
      return null;
    }
    case "HMW_192": { // Volley Fire — step 1: which friendly unit deals the damage (its Raid).
      return chooseFriendlyForPowerDamage("HMW_192", player);
    }
    case "HMW_098": { // Resonate — "If a friendly non-leader unit shares a Trait with a friendly
                      // leader, heal 4 damage from a unit or base." Unmet: the event still plays.
      if (!FriendlyNonLeaderSharesTraitWithLeader(player)) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: allUnitsAndBasesPlayIds(),
        continuation: null,
      };
    }
    case "HMW_046": { // Krrsantan (Santo) — "When Played: You may deal damage equal to the number of
                      // resources you control minus 3 to a ground unit." Ready and exhausted both
                      // count; the amount is read when the damage lands (see the dispatch case).
      if (GetResources(player).length - 3 <= 0) return null;
      const ground046 = AllGroundUnits();
      if (ground046.length === 0) return null;
      return optionalTarget("HMW_046", player, ground046.map(u => u.playId),
        "Deal damage equal to your resources minus 3 to a ground unit?", { yesLabel: "Deal damage" });
    }
    case "HMW_242": { // Occupation Officer — "When Played: If you control 6 or more resources, you may
                      // give a Weakness token to a unit." Any unit; herself included.
      if (GetResources(player).length < 6) return null;
      const units242 = AllUnits();
      if (units242.length === 0) return null;
      return optionalTarget("HMW_242", player, units242.map(u => u.playId),
        "Give a Weakness token to a unit?", { yesLabel: "Give" });
    }
    case "HMW_199": { // Geonosian Picador — "When Played: Create a Beast token. Then, give a Weakness
                      // token to a friendly unit." The Beast is a legal target, so it must exist
                      // before the choice — but a unit's When Played can run twice (preview, then
                      // the real run), so the Beast is made once per play, guarded by a marker.
      const game199 = GetGame();
      if (!game199 || !playId) return null;
      const made199 = game199.currentGameState.currentEffects.some(
        e => e.cardId === "HMW_199_beast" && e.targetPlayId === playId);
      if (!made199) {
        game199.currentGameState.currentEffects.push({ cardId: "HMW_199_beast", duration: "Phase", affectedPlayer: player, targetPlayId: playId });
        CreateBeast(game199.currentGameState, player, game199.gameLog, "HMW_199");
      }
      const friendly199 = GetUnitsForPlayer(player);
      if (friendly199.length === 0) return null;
      return mandatoryTarget("HMW_199", player, friendly199.map(u => u.playId));
    }
    case "HMW_062": { // Nuvo Vindi — "When Played: You may give a Weakness token to a unit."
                      // "A unit", not "an enemy unit", so his own side is fair game — himself
                      // included, since he is already in play by the time this resolves.
      const units062 = AllUnits();
      if (units062.length === 0) return null;
      return optionalTarget("HMW_062_WP", player, units062.map(u => u.playId),
        "Give a Weakness token to a unit?", { yesLabel: "Give" });
    }
    case "HMW_102": { // Dragon's Might — "Defeat a non-leader unit with 4 or less power."
                      // The power limit reads CURRENT power, not printed: the event resolves when
                      // announced, so a buff can carry a unit out of range and a debuff into it.
      const eligible102 = DefeatableNonLeadersWithPowerAtMost(player, 4);
      if (eligible102.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible102.map(u => u.playId));
    }
    case "SOR_078": // Vanquish — "Defeat a non-leader unit."
    case "LOF_264": // It's Worse — same text.
    case "TWI_077": { // reprint of SOR_078
      const eligible078 = AllUnits().filter(u =>
        !Unit.FromInterface(u).IsLeader()
        // A unit immune to enemy card abilities (SHD_187) can't be defeated by an opponent's Vanquish.
        && !(UnitImmuneToEnemyDefeat(u) && u.controller !== player),
      );
      if (eligible078.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible078.map(u => u.playId));
    }
    case "LOF_079": { // Shatterpoint — "Choose one: …"
      const modeALive = shatterpointLowHpTargets().length > 0;
      // Mode B needs both the Force token to spend and something to defeat with it.
      const modeBLive = HasTheForce(player) && shatterpointAnyTargets().length > 0;

      if (modeALive && modeBLive) {
        return {
          type: "choose-one",
          cardId,
          player,
          options: [
            { id: "defeat_low_hp", label: "Defeat a unit with 3 or less remaining HP" },
            { id: "use_force_then_defeat", label: "Use the Force, then defeat a unit" },
          ],
          continuation: null,
        };
      }
      // Only one mode is executable — no choice to present.
      if (modeALive) return shatterpointModeA(cardId, player);
      if (modeBLive) return shatterpointModeB(cardId, player, game.gameLog);
      return null; // neither mode can be carried out
    }
    case "JTL_043": { // No Glory, Only Results — "Take control of a non-leader unit, then defeat it."
      const eligible043 = AllUnits().filter(u => !Unit.FromInterface(u).IsLeader());
      if (eligible043.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible043.map(u => u.playId));
    }
    case "LAW_133": { // Lost and Forgotten — "Defeat a non-leader unit. If you do, heal 3 damage from your base."
      const eligible133 = AllUnits().filter(u => !Unit.FromInterface(u).IsLeader());
      // No legal target → nothing is defeated, so the "if you do" heal never happens.
      if (eligible133.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible133.map(u => u.playId));
    }
    case "ASH_103": { // Long Live the Empire — "Defeat a friendly Imperial unit. If you do, resource the top card of your deck."
      const eligible103 = AllUnits().filter(u => u.controller === player && TraitContains(u.cardId, "Imperial", player, u.playId));
      // No eligible friendly Imperial unit → the event still resolves, just with no effect.
      if (eligible103.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible103.map(u => u.playId));
    }
    case "SHD_181": { // Pillage — "Choose a player. They discard 2 cards from their hand."
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Who discards 2 cards?",
        yesLabel: "You discard 2",
        noLabel: "Opponent discards 2",
        onYes: null,
        continuation: null,
      };
    }
    case "SEC_258": // Grassroots Resistance — "Deal 3 damage to a unit. Heal 3 damage from your base."
    case "ASH_258": { // reprint of SEC_258
      const eligible258 = AllUnits();
      if (eligible258.length === 0) {
        // No unit to damage, but the heal is not conditional on it — do it now.
        HealBaseForPlayer(game.currentGameState, player, 3, game.gameLog, cardId);
        return null;
      }
      return mandatoryTarget(cardId, player, eligible258.map(u => u.playId));
    }
    case "SOR_135": { // Emperor Palpatine — When Played: Deal 6 damage divided as you choose among enemy units.
      const enemies135 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies135.length === 0) return null;
      return {
        type: "spread-damage",
        cardId,
        player,
        totalDamage: 6,
        optional: false,
        eligiblePlayIds: enemies135.map(u => u.playId),
        continuation: null,
      } satisfies SpreadDamagePending;
    }
    case "TWI_229": // Battle Droid Escort — When Played: Create a Battle Droid token. (auto-resolves in when-played-trigger — resolveWhenPlayed is also called as a preview, so the effect must NOT live here or it doubles)
      return null;
    case "TWI_190": { // On the Doorstep — "Create 3 Battle Droid tokens and ready them."
      const gs190 = game.currentGameState;
      const d1 = CreateBattleDroid(gs190, player, game.gameLog, cardId);
      const d2 = CreateBattleDroid(gs190, player, game.gameLog, cardId);
      const d3 = CreateBattleDroid(gs190, player, game.gameLog, cardId);
      for (const d of [d1, d2, d3]) ReadyUnit(gs190, d);
      return null;
    }
    case "TWI_086": { // Admiral Trench — "When Played: Return up to 3 units that were defeated this phase from your discard pile to your hand."
      const gs086 = game.currentGameState;
      const playerState086 = player === 1 ? gs086.player1 : gs086.player2;
      const defeatedPlayIds086 = new Set(
        gs086.roundState.cardsLeftPlayThisPhase
          .filter(c => c.fromPlayer === player && c.reason === "defeated")
          .map(c => c.playId)
      );
      const eligible086 = playerState086.discard
        .filter(d => defeatedPlayIds086.has(d.playId))
        .map(d => d.playId);
      if (eligible086.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId,
        player,
        maxCount: 3,
        eligiblePlayIds: eligible086,
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "SOR_106": { // Attack Pattern Delta
      const friendlies = GetUnitsForPlayer(player);
      if (friendlies.length === 0) return null;
      const allIds = friendlies.map(u => u.playId);
      return {
        type: "ability-target",
        cardId: "SOR_106_3",
        player,
        fromPlayIds: allIds,
        continuation: {
          type: "ability-target",
          cardId: "SOR_106_2",
          player,
          fromPlayIds: allIds, // stale — refreshed in applyAbilityEffect for SOR_106_3
          continuation: {
            type: "ability-target",
            cardId: "SOR_106_1",
            player,
            fromPlayIds: allIds, // stale — refreshed in applyAbilityEffect for SOR_106_2
            continuation: null,
          },
        },
      };
    }
    case "SOR_080": // General Tagge — When Played: Give an Experience token to each of up to 3 TROOPER units.
    case "SHD_081": { // reprint of SOR_080
      const troopers = AllUnits().filter(u => TraitContains(u.cardId, "Trooper", u.controller, u.playId));
      if (troopers.length === 0) return null;
      return {
        type: "give-xp-multiple",
        cardId,
        player,
        maxCount: 3,
        eligiblePlayIds: troopers.map(u => u.playId),
        continuation: null,
      } satisfies GiveXpMultiplePending;
    }
    case "JTL_106": { // Unity of Purpose — For each friendly unit with a different name, give each unit you control +1/+1 for this phase.
      const gs106 = game.currentGameState;
      const friendlyUnits106 = player === 1
        ? [...gs106.player1.groundArena, ...gs106.player1.spaceArena]
        : [...gs106.player2.groundArena, ...gs106.player2.spaceArena];
      const distinctCount106 = new Set(friendlyUnits106.map(u => u.cardId)).size;
      if (distinctCount106 === 0) return null;
      for (let i = 0; i < distinctCount106; i++) {
        gs106.currentEffects.push({
          cardId: "JTL_106",
          duration: "Phase",
          affectedPlayer: player,
        });
      }
      game.gameLog.push(`${CardTitle(cardId)}: giving each friendly unit +${distinctCount106}/+${distinctCount106} for this phase.`);
      return null;
    }
    case "JTL_181": { // Planetary Bombardment — "Deal 8 indirect damage to a player. If you
                      // control a Capital Ship unit, deal 12 indirect damage instead."
      const capital181 = GetUnitsForPlayer(player).some(
        u => TraitContains(u.cardId, "Capital Ship", player, u.playId),
      );
      return {
        type: "choose-indirect-target",
        cardId,
        sourcePlayer: player,
        totalDamage: capital181 ? 12 : 8,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    }
    case "JTL_234": // Torpedo Barrage — Deal 5 indirect damage to a player.
      return {
        type: "choose-indirect-target",
        cardId,
        sourcePlayer: player,
        totalDamage: 5,
        continuation: null,
      } satisfies ChooseIndirectTargetPending;
    case "SOR_087": // Darth Vader — Search top 10 of deck for Villainy units with combined cost ≤ 3, play each for free.
      return searchDeck(cardId, player, 10, "play", { filter: { type: "Unit", aspect: "Villainy", maxCost: 3 }, maxCombinedCost: 3, costModifier: "free" });
    case "SOR_104": // U-Wing Reinforcement — Search top 10 of deck for up to 3 units with combined cost ≤ 7, play each for free.
      return searchDeck(cardId, player, 10, "play", { filter: { type: "Unit", maxCost: 7 }, maxChoices: 3, maxCombinedCost: 7, costModifier: "free" });
    case "SOR_123": // Recruit — Search top 5 of deck for a unit, reveal it, and draw it.
      return searchDeck(cardId, player, 5, "draw", { filter: { type: "Unit" }, maxChoices: 1 });
    case "IC27_027": // reprint of SOR_039
    case "SOR_039": // AT-AT Suppressor — When Played: Exhaust all ground units. (auto-resolves in when-played-trigger)
      return null;
    case "SOR_111": // Patrolling V-Wing — When Played: Draw a card. (auto-resolves in when-played-trigger)
    case "TWI_107": // Patrolling V-Wing (TWI reprint)
    case "IC27_156": // reprint of LOF_194
    case "LOF_194": // J-Type Nubian Starship
    case "TWI_208": // Favorable Delegate
      return null;
    case "SOR_132": { // Imperial Interceptor — When Played: You may deal 3 damage to a space unit.
      const spaceUnits132 = AllSpaceUnits();
      if (spaceUnits132.length === 0) return null;
      return optionalTarget(cardId, player, spaceUnits132.map(u => u.playId),
        "Deal 3 damage to a space unit?", { yesLabel: "Deal 3", sourcePlayId: playId });
    }
    case "ASH_194": { // Snub Fighter Squadron — When Played: Deal 1 damage to a space unit. (mandatory)
      const spaceUnits194 = AllSpaceUnits();
      if (spaceUnits194.length === 0) return null;
      return mandatoryTarget(cardId, player, spaceUnits194.map(u => u.playId));
    }
    case "SHD_197": { // L3-37 — When Played: You may rescue a captured card. If you don't, give a Shield token to this unit.
      // If there is nothing to rescue, the "If you don't" fallback (Shield to self) auto-resolves in
      // resolveWhenPlayedTrigger (this preview is called twice for units, so it must stay side-effect-free).
      if (!playId) return null;
      if (AllCaptives().length === 0) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        sourcePlayId: playId,
        helperText: "Rescue a captured card? (If you don't, give a Shield token to L3-37.)",
        yesLabel: "Rescue",
        noLabel: "Give Shield",
        onYes: null,
        continuation: null,
      };
    }
    case "TS26_77": { // Deployed Droideka — When Played: You may pay 2 resources. If you do, give an Experience token and a Shield token to this unit.
      if (!playId) return null;
      if (spendableFor(game.currentGameState, player) < 2) return null; // can't afford → no offer
      return {
        type: "ability-option",
        cardId,
        player,
        sourcePlayId: playId,
        helperText: "Pay 2 resources to give this unit an Experience token and a Shield token?",
        yesLabel: "Pay 2",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "HMW_158": // Battle-Scarred Destroyer — "Deal 4 damage to a friendly unit." (itself included)
    case "SHD_235": { // Ruthless Assassin — When Played: Deal 2 damage to a friendly unit. (mandatory)
      const friendly235 = GetUnitsForPlayer(player);
      if (friendly235.length === 0) return null;
      return mandatoryTarget(cardId, player, friendly235.map(u => u.playId));
    }
    case "LOF_158": { // Hyena Bomber — When Played: If you control another Aggression unit, you may deal 2 damage to a ground unit.
      if (!PlayerHasUnitWithAspectInPlay(player, "Aggression", true, playId)) return null;
      const groundUnits158 = AllGroundUnits();
      if (groundUnits158.length === 0) return null;
      return optionalTarget(cardId, player, groundUnits158.map(u => u.playId),
        "Deal 2 damage to a ground unit?", { yesLabel: "Deal 2", sourcePlayId: playId });
    }
    case "ASH_196": { // Gorian Shard's Corsair — When Played/On Attack: may deal 2 damage to a unit.
      const allUnits196 = AllUnits();
      if (allUnits196.length === 0) return null;
      return optionalTarget(cardId, player, allUnits196.map(u => u.playId),
        "Deal 2 damage to a unit?", { yesLabel: "Deal 2", sourcePlayId: playId });
    }
    case "SOR_134": { // Ruthless Raider — When Played: Deal 2 to enemy base + 2 to an enemy unit.
      // resolveWhenPlayed must stay side-effect-free (for units it is called both as a preview
      // in queueUnitEntryTriggers AND on trigger-bag drain, so any mutation here double-applies).
      // Base + unit damage are applied together when the ability-target resolves (applyAbilityEffect),
      // or, when there is no enemy unit to hit, in resolveWhenPlayedTrigger (drained once).
      const gs134 = game.currentGameState;
      const oppState134 = player === 1 ? gs134.player2 : gs134.player1;
      const enemyUnits134 = [...oppState134.groundArena, ...oppState134.spaceArena];
      if (enemyUnits134.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: enemyUnits134.map(u => u.playId),
        continuation: null,
      };
    }
    case "ASH_179": { // Boba Fett's Rancor — When Played: Deal 5 to your base. Then, deal 5 to an
                      // enemy ground unit. Then, deal 5 more to the same unit.
      // resolveWhenPlayed must stay side-effect-free (see SOR_134 above). Base damage + both hits
      // are applied together when the ability-target resolves (applyAbilityEffect), or, when there
      // is no enemy ground unit, in resolveWhenPlayedTrigger (drained once) — base damage only.
      const enemyGroundUnits179 = AllGroundUnits().filter(u => u.controller !== player);
      if (enemyGroundUnits179.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: enemyGroundUnits179.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_189": { // Leia Organa — When Played: Either ready a resource or exhaust a unit.
      const pState189 = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      const exhaustedResources189 = pState189.resources.filter(r => !r.ready);
      const allReadyUnits189 = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)].filter(u => u.ready);
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Ready a resource (Yes) or exhaust a unit (No)?",
        yesLabel: "Ready a resource",
        noLabel: "Exhaust a unit",
        onYes: exhaustedResources189.length > 0 ? {
          type: "ability-target",
          cardId: "SOR_189_ready",
          player,
          fromPlayIds: exhaustedResources189.map(r => r.playId),
          continuation: null,
        } : null,
        continuation: allReadyUnits189.length > 0 ? {
          type: "ability-target",
          cardId: "SOR_189_exhaust",
          player,
          fromPlayIds: allReadyUnits189.map(u => u.playId),
          continuation: null,
        } : null,
      };
    }
    case "SOR_202": // Cantina Bouncer — When Played: You may return a non-leader unit to its owner's hand.
    case "LAW_241": { // The Blade Wing — same text.
      const nonLeaders202 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (nonLeaders202.length === 0) return null;
      return optionalTarget(cardId, player, nonLeaders202.map(u => u.playId),
        "Return a non-leader unit to its owner's hand?",
        { yesLabel: "Bounce", sourcePlayId: playId });
    }
    case "SOR_075": { // It Binds All Things — Heal up to 3 from a unit. If Force unit, may deal that much to another unit.
      const allUnits075 = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)].map(u => u.playId);
      return {
        type: "spread-heal",
        cardId,
        player,
        maxHeal: 3,
        eligiblePlayIds: allUnits075,
        afterHeal: PlayerHasUnitWithTraitInPlay(player, "Force")
          ? { type: "deal-healed-to-unit", eligiblePlayIds: allUnits075, optional: true }
          : undefined,
        continuation: null,
      } satisfies SpreadHealPending;
    }
    case "LOF_041": { // Drain Essence — "Deal 2 damage to a unit. The Force is with you."
      // Two independent sentences: the Force token is NOT conditional on the damage, so with no
      // unit to hit the damage fizzles and the token is still created.
      const allUnits041 = AllUnits();
      if (allUnits041.length === 0) {
        CreateForceToken(player, game.gameLog, cardId);
        return null;
      }
      return mandatoryTarget(cardId, player, allUnits041.map(u => u.playId));
    }
    case "LOF_075": // Cure Wounds — "Use the Force. If you do, heal 6 damage from a unit."
    case "LOF_172": { // Sorcerous Blast — "Use the Force. If you do, deal 3 damage to a unit."
      // "Use the Force" is a "may": only offer it when the player controls the Force.
      if (!HasTheForce(player)) return null;
      const isHeal = cardId === "LOF_075";
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: isHeal
          ? "Use the Force to heal 6 damage from a unit?"
          : "Use the Force to deal 3 damage to a unit?",
        yesLabel: "Use the Force",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "JTL_039": { // Chimaera — "You may use a 'When Defeated' ability on another friendly unit."
                      // The chosen unit is NOT defeated; only its ability is used.
      const eligible039 = GetUnitsForPlayer(player)
        .filter(u => u.playId !== playId && UnitHasWhenDefeatedAbility(u));
      if (eligible039.length === 0) return null;
      return optionalTarget("JTL_039", player, eligible039.map(u => u.playId),
        "Use a “When Defeated” ability on another friendly unit?",
        { yesLabel: "Use it" });
    }
    case "LOF_070": { // Anakin Skywalker (Champion of Mortis) — TWO independent When Played abilities:
                      //   "If there is a Heroism card in your discard pile, you may give a unit -3/-3 for this phase."
                      //   "If there is a Villainy card in your discard pile, you may give a unit -3/-3 for this phase."
                      // Both can be live at once; they are simultaneous triggers, so the controller
                      // orders them (the first debuff can defeat a unit and change the second's targets).
      const units070 = AllUnits();
      if (units070.length === 0) return null;
      const heroism070 = PlayerHasAspectInDiscard(player, "Heroism");
      const villainy070 = PlayerHasAspectInDiscard(player, "Villainy");
      if (!heroism070 && !villainy070) return null;
      if (heroism070 && villainy070) {
        return {
          type: "choose-one",
          cardId: "LOF_070",
          player,
          options: [
            { id: "heroism", label: "Resolve the Heroism ability first" },
            { id: "villainy", label: "Resolve the Villainy ability first" },
          ],
          continuation: null,
        } satisfies ChooseOnePending;
      }
      return anakinMortisAbility(heroism070 ? "heroism" : "villainy", player, null);
    }
    case "SOR_074": // Repair — Heal 3 damage from a unit or base.
    case "JTL_075": {
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: allUnitsAndBasesPlayIds(),
        continuation: null,
      };
    }
    case "SHD_178": // Daring Raid — "Deal 2 damage to a unit or base." (TWI_170 is an identical reprint.)
    case "TWI_170": {
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: allUnitsAndBasesPlayIds(),
        continuation: null,
      };
    }
    case "IBH_066": // Too Strong for Blasters — "Heal 2 damage from a unit."
    case "IBH_091":
    case "IBH_061": // We're In Trouble — "Deal 3 damage to a unit."
    case "IBH_086": {
      const units066 = AllUnits();
      if (units066.length === 0) return null;
      return { type: "ability-target", cardId, player, fromPlayIds: units066.map(u => u.playId), continuation: null };
    }
    case "IBH_013": { // Recovery — "Heal 5 damage from a unit." Any unit, damaged or not.
      const units013 = AllUnits();
      if (units013.length === 0) return null;
      return mandatoryTarget(cardId, player, units013.map(u => u.playId));
    }
    case "IBH_052": { // Watch This — "Return a non-leader unit that costs 6 or less to its owner's
                      // hand. Exhaust each other enemy unit in the same arena." A unit that can't
                      // be returned by enemy abilities (JTL_103) is still a legal target: it stays,
                      // and the exhaust still happens.
      const eligible052 = AllUnits().filter(u =>
        !Unit.FromInterface(u).IsLeader() && (CardCost(u.cardId) ?? 0) <= 6);
      if (eligible052.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible052.map(u => u.playId));
    }
    case "JTL_042": { // Power from Pain — "Give a unit +1/+0 for this phase for each damage on it."
      const units042 = AllUnits();
      if (units042.length === 0) return null;
      return mandatoryTarget(cardId, player, units042.map(u => u.playId));
    }
    case "JTL_055": { // You're All Clear, Kid — "Defeat an enemy space unit with 3 or less remaining
                      // HP. If you do and an opponent controls no space units, you may give an
                      // Experience token to a unit."
      const gs055 = GetGame()?.currentGameState;
      if (!gs055) return null;
      const eligible055 = GetPlayer(gs055, GetOtherPlayer(player)).spaceArena
        .filter(u => UnitRemainingHp(u) <= 3 && !UnitImmuneToEnemyDefeat(u));
      if (eligible055.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible055.map(u => u.playId));
    }
    case "IBH_059": // Target the Main Generator — "Deal 2 damage to a base." (either base)
    case "IBH_071":
      return { type: "ability-target", cardId, player, fromPlayIds: [], fromZones: ["Base"], continuation: null };
    case "IBH_005": // I'll Cover For You — "Deal 1 damage to an enemy unit and 1 damage to another enemy unit."
    case "IBH_039": {
      const opponent005 = player === 1 ? 2 : 1;
      const enemies005 = GetUnitsForPlayer(opponent005);
      if (enemies005.length === 0) return null;
      return { type: "ability-target", cardId: "IBH_005_a", player, fromPlayIds: enemies005.map(u => u.playId), continuation: null };
    }
    case "IBH_021": // Improvised Detonation — "Attack with a unit. It gets +2/+0 for this attack."
    case "IBH_030":
    case "LOF_224": // Pounce — "Attack with a Creature unit. It gets +4/+0 for this attack."
    case "HMW_239": { // Pounce (HMW reprint)
      const { trait: trait021 } = ATTACK_WITH_POWER_BUFF_EVENTS[cardId];
      const ready021 = GetUnitsForPlayer(player, true)
        .filter(u => !trait021 || TraitContains(u.cardId, trait021, u.controller, u.playId));
      if (ready021.length === 0) return null;
      return { type: "ability-target", cardId, player, fromPlayIds: ready021.map(u => u.playId), continuation: null };
    }
    case "IBH_104": { // The Desolation of Hoth — "Defeat up to 2 enemy units that each cost 3 or less."
      const opponent104 = player === 1 ? 2 : 1;
      const targets104 = GetUnitsForPlayer(opponent104).filter(u => (CardCost(u.cardId) ?? 0) <= 3);
      if (targets104.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "IBH_104",
        player,
        fromPlayIds: targets104.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 2,
        continuation: null,
      };
    }
    case "IBH_095": { // You Have Failed Me — "Defeat a friendly unit. If you do, ready a friendly unit with 5 or less power."
      const friendly095 = GetUnitsForPlayer(player);
      if (friendly095.length === 0) return null;
      return mandatoryTarget("IBH_095", player, friendly095.map(u => u.playId));
    }
    case "SOR_076": { // Make an Opening — Give a unit –2/–2 for this phase. Heal 2 from own base.
      const allUnits076 = AllUnits();
      if (allUnits076.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits076.map(u => u.playId));
    }
    case "JTL_072": { // Wing Guard Security Team — "When Played: Give a Shield token to each of up to 2 Fringe units."
      const fringe072 = AllUnits().filter(u => TraitContains(u.cardId, "Fringe", u.controller, u.playId));
      if (fringe072.length === 0) return null;
      return { type: "budget-select", cardId, player, eligiblePlayIds: fringe072.map(u => u.playId), maxCount: 2, continuation: null } satisfies BudgetSelectPending;
    }
    case "JTL_097": { // Leia Organa (Pilots, To Your Stations) — "When Played: You may attack with a Pilot unit
                      // or a unit with a Pilot on it. It gets +1/+0 and gains Restore 1 for this attack."
      const pilots097 = GetUnitsForPlayer(player, true).filter(u => u.playId !== playId && CanUnitAttack(u)
        && (TraitContains(u.cardId, "Pilot", player, u.playId) || u.upgrades.some(x => IsPilotUpgrade(x.cardId))));
      if (pilots097.length === 0) return null;
      return optionalTarget(cardId, player, pilots097.map(u => u.playId), "Attack with a Pilot unit or a unit with a Pilot on it?", { yesLabel: "Attack" });
    }
    case "JTL_154": // Profundity — "When Played: Choose a player. They discard a card from their hand. …"
      return ProfundityChoice(player, null);
    case "JTL_210": { // The Mandalorian (Weathered Pilot) — "When played as a unit: Exhaust up to 2 ground units."
      const ground210 = AllGroundUnits().filter(u => u.playId !== playId);
      if (ground210.length === 0) return null;
      return { type: "budget-select", cardId, player, eligiblePlayIds: ground210.map(u => u.playId), maxCount: 2, continuation: null } satisfies BudgetSelectPending;
    }
    case "LOF_039": { // Darth Sidious (The Phantom Menace) — "When Played: You may use the Force. If you do,
                      // defeat each non-Sith unit with 3 or less remaining HP."
      if (!HasTheForce(player)) return null;
      return { type: "ability-option", cardId, player, sourcePlayId: playId, helperText: "Use the Force to defeat each non-Sith unit with 3 or less remaining HP?", yesLabel: "Use the Force", continuation: null } satisfies AbilityOptionPending;
    }
    case "LOF_114": { // Kaadu — "When Played: You may give another friendly unit Overwhelm for this phase."
      const others114 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others114.length === 0) return null;
      return optionalTarget(cardId, player, others114.map(u => u.playId), "Give another friendly unit Overwhelm for this phase?", { yesLabel: "Give Overwhelm" });
    }
    case "LOF_137": // Savage Opress (Imbued With Hate) — "When Played: You may use the Force. If you don't,
                    // deal 9 damage to your base."
      return SavageOpressChoice(player, playId, null);
    case "JTL_130": { // Timely Reinforcements (Event) — "Choose an opponent. For every 2 resources they control,
                      // create an X-Wing token and give it Sentinel for this phase."
      const count130 = Math.floor(GetPlayer(game.currentGameState, player === 1 ? 2 : 1).resources.length / 2);
      for (let i = 0; i < count130; i++) {
        const x130 = CreateXWing(game.currentGameState, player, game.gameLog, cardId);
        game.currentGameState.currentEffects.push({ cardId: "JTL_130", duration: "Phase", affectedPlayer: player, targetPlayId: x130.playId });
      }
      return null;
    }
    case "JTL_229": { // Diversion (Event) — "Give a unit Sentinel for this phase."
      const units229 = AllUnits();
      if (units229.length === 0) return null;
      return mandatoryTarget(cardId, player, units229.map(u => u.playId));
    }
    case "LOF_126": { // Overpower (Event) — "Give a unit +3/+3 and Overwhelm for this phase."
      const units126 = AllUnits();
      if (units126.length === 0) return null;
      return mandatoryTarget(cardId, player, units126.map(u => u.playId));
    }
    case "TWI_036": { // Devastating Gunship — "When Played: Defeat an enemy unit with 2 or less remaining HP."
      const doomed036 = GetUnitsForPlayer(player === 1 ? 2 : 1).filter(u => UnitRemainingHp(u) <= 2 && !UnitImmuneToEnemyDefeat(u));
      if (doomed036.length === 0) return null;
      return mandatoryTarget(cardId, player, doomed036.map(u => u.playId));
    }
    case "TWI_039": { // Malevolence — "When Played: Give an enemy unit –4/–0 for this phase. It can't attack for this phase."
      const enemies039 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies039.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies039.map(u => u.playId));
    }
    case "TWI_044": { // Kashyyyk Defender — "When Played: Heal up to 2 damage from another unit and deal that
                      // much damage to this unit." Only a damaged other unit gives anything to heal.
      const damaged044 = AllUnits().filter(u => u.playId !== playId && u.damage > 0);
      if (damaged044.length === 0 || !playId) return null;
      return { ...mandatoryTarget(cardId, player, damaged044.map(u => u.playId)), sourcePlayId: playId };
    }
    case "TWI_046": // Captain Typho — "When Played: Give a unit Sentinel for this phase."
      return mandatoryTarget(cardId, player, AllUnits().map(u => u.playId));
    case "TWI_050": // Luminara Unduli (Soft-Spoken Master) — "When Played: Choose a base. Heal 1 damage from
                    // it for each unit you control."
      return { ...mandatoryTarget(cardId, player, ["player1.base", "player2.base"]), fromZones: ["Base"] };
    case "TWI_115": { // Osi Sobeck — "When Played: This unit captures an enemy non-leader ground unit with cost
                      // equal to or less than the number of resources paid to play this unit."
      const paid115 = game.currentGameState.currentEffects.filter(e => e.cardId === "TWI_115_paid" && e.affectedPlayer === player).pop()?.value ?? 0;
      const victims115 = GetUnitsForPlayer(player === 1 ? 2 : 1).filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(u)
        && UnitArenaOf(game.currentGameState, u.playId) === "Ground" && (CardCost(u.cardId) ?? 0) <= paid115);
      if (victims115.length === 0 || !playId) return null;
      return { ...mandatoryTarget(cardId, player, victims115.map(u => u.playId)), sourcePlayId: playId };
    }
    case "TWI_138": { // Count Dooku (Fallen Jedi) — "For each unit you exploited while playing this card, you
                      // may deal damage to an enemy unit equal to the power of the exploited unit."
                      // One optional prompt per exploited unit, in order.
      const powers138 = game.currentGameState.currentEffects.filter(e => e.cardId === "TWI_138_exploited" && e.affectedPlayer === player).map(e => e.value ?? 0);
      const enemies138 = GetUnitsForPlayer(player === 1 ? 2 : 1).map(u => u.playId);
      if (powers138.length === 0 || enemies138.length === 0) return null;
      let chain138: PendingResolution | null = null;
      for (const p138 of [...powers138].reverse()) {
        chain138 = { ...optionalTarget("TWI_138", player, enemies138, `Deal ${p138} damage to an enemy unit?`, { yesLabel: `Deal ${p138}`, continuation: chain138 }) };
        (chain138 as AbilityOptionPending).amount = p138;
        if ((chain138 as AbilityOptionPending).onYes) ((chain138 as AbilityOptionPending).onYes as AbilityTargetPending).amount = p138;
      }
      return chain138;
    }
    case "TWI_149": { // Low Altitude Gunship — "When Played: Choose an enemy unit. Deal 1 damage to it for each
                      // friendly Republic unit."
      const enemies149 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies149.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies149.map(u => u.playId));
    }
    case "TWI_167": { // Heavy Persuader Tank — "When Played: You may deal 2 damage to a ground unit."
      const ground167 = AllGroundUnits();
      if (ground167.length === 0) return null;
      return optionalTarget(cardId, player, ground167.map(u => u.playId), "Deal 2 damage to a ground unit?", { yesLabel: "Deal 2" });
    }
    case "TWI_198": // Enfys Nest (Champion of Justice) — "When Played: You may return a weaker enemy …"
      return EnfysNest198Offer(player, playId, null);
    case "TWI_215": { // Geonosis Patrol Fighter — "When Played: You may return a non-leader unit that costs 3
                      // or less to its owner's hand." Either side.
      const cheap215 = AllUnits().filter(u => !IsLeaderUnit(u) && (CardCost(u.cardId) ?? 0) <= 3
        && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
      if (cheap215.length === 0) return null;
      return optionalTarget(cardId, player, cheap215.map(u => u.playId), "Return a non-leader unit that costs 3 or less to its owner's hand?", { yesLabel: "Return" });
    }
    case "TWI_217": { // Tri-Droid Suppressor — "When Played: Exhaust an enemy ground unit."
      const enemies217 = GetUnitsForPlayer(player === 1 ? 2 : 1).filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Ground");
      if (enemies217.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies217.map(u => u.playId));
    }
    case "JTL_038": { // Corvus — "When Played: You may attach a friendly Pilot unit or upgrade to this unit."
                      // Not while he already carries a Pilot.
      const corvus038 = playId ? GetUnitByPlayId(game.currentGameState, playId) : null;
      if (!corvus038 || corvus038.upgrades.some(u => IsPilotUpgrade(u.cardId))) return null;
      const pilotUnits038 = GetUnitsForPlayer(player).filter(u => u.playId !== playId && !IsLeaderUnit(u) && TraitContains(u.cardId, "Pilot", player, u.playId) && PilotingCost(u.cardId) >= 0);
      const pilotUpgrades038 = GetUnitsForPlayer(player).filter(u => u.playId !== playId)
        .flatMap(u => u.upgrades.filter(x => IsPilotUpgrade(x.cardId) && x.controller === player && !CardIsLeader(x.cardId)));
      const options038 = [...pilotUnits038.map(u => u.playId), ...pilotUpgrades038.map(x => x.playId)];
      if (options038.length === 0) return null;
      return optionalTarget(cardId, player, options038, "Attach a friendly Pilot to Corvus?", { yesLabel: "Attach", sourcePlayId: playId });
    }
    case "TWI_074": { // Guarding the Way (Event) — "Give a unit Sentinel for this phase. If you have the
                      // initiative, also give that unit +2/+2 for this phase."
      const units074 = AllUnits();
      if (units074.length === 0) return null;
      return mandatoryTarget(cardId, player, units074.map(u => u.playId));
    }
    case "TWI_129": { // In Defense of Kamino (Event) — "For this phase, each friendly Republic unit gains
                      // Restore 2 and: 'When Defeated: Create a Clone Trooper token.'" The units in play now.
      for (const u of GetUnitsForPlayer(player).filter(x => TraitContains(x.cardId, "Republic", player, x.playId))) {
        game.currentGameState.currentEffects.push({ cardId: "TWI_129", duration: "Phase", affectedPlayer: player, targetPlayId: u.playId });
      }
      game.gameLog.push(`${CardTitle(cardId)}: each friendly Republic unit gains Restore 2 and a Clone Trooper When Defeated for this phase.`);
      return null;
    }
    case "TWI_249": { // Heroes on Both Sides (Event) — "Choose up to 1 Republic unit and up to 1 Separatist
                      // unit. Give each chosen unit +2/+2 and Saboteur for this phase."
      const rep249 = AllUnits().filter(u => TraitContains(u.cardId, "Republic", u.controller, u.playId)).map(u => u.playId);
      const sep249 = AllUnits().filter(u => TraitContains(u.cardId, "Separatist", u.controller, u.playId)).map(u => u.playId);
      const sepStep249 = sep249.length > 0 ? optionalTarget("TWI_249", player, sep249, "Give a Separatist unit +2/+2 and Saboteur?", { yesLabel: "Choose" }) : null;
      if (rep249.length === 0) return sepStep249;
      return optionalTarget("TWI_249", player, rep249, "Give a Republic unit +2/+2 and Saboteur?", { yesLabel: "Choose", continuation: sepStep249 });
    }
    case "TWI_250": { // Sword and Shield Maneuver (Event) — "Give each friendly Trooper unit Raid 1 for this
                      // phase. Give each friendly Jedi unit Sentinel for this phase." One effect per
                      // unit in play now; the Raid and Sentinel readers check the trait.
      for (const u of GetUnitsForPlayer(player).filter(x => TraitContains(x.cardId, "Trooper", player, x.playId) || TraitContains(x.cardId, "Jedi", player, x.playId))) {
        game.currentGameState.currentEffects.push({ cardId: "TWI_250", duration: "Phase", affectedPlayer: player, targetPlayId: u.playId });
      }
      game.gameLog.push(`${CardTitle(cardId)}: friendly Troopers gain Raid 1 and friendly Jedi gain Sentinel for this phase.`);
      return null;
    }
    case "SHD_049": { // The Mandalorian (Wherever I Go, He Goes) — "When Played: You may heal all damage
                      // from a unit that costs 2 or less and give 2 Shield tokens to it." Either side.
      const cheap049 = AllUnits().filter(u => (CardCost(u.cardId) ?? 0) <= 2);
      if (cheap049.length === 0) return null;
      return optionalTarget(cardId, player, cheap049.map(u => u.playId),
        "Heal all damage from a unit that costs 2 or less and give it 2 Shield tokens?", { yesLabel: "Heal + Shields" });
    }
    case "SHD_050": { // Chewbacca (Pykesbane) — "When Played: You may defeat a unit with 5 or less
                      // remaining HP." Any unit, leaders included; enemy units immune to defeat out.
      const doomed050 = AllUnits().filter(u => UnitRemainingHp(u) <= 5 && (u.controller === player || !UnitImmuneToEnemyDefeat(u)));
      if (doomed050.length === 0) return null;
      return optionalTarget(cardId, player, doomed050.map(u => u.playId), "Defeat a unit with 5 or less remaining HP?", { yesLabel: "Defeat" });
    }
    case "SHD_092": { // Finalizer — "When Played: Choose any number of friendly units. Each of those units
                      // captures an enemy non-leader unit in the same arena." Only units with a capture
                      // available are offered; choosing none declines.
      const enemy092 = player === 1 ? 2 : 1;
      const captors092 = GetUnitsForPlayer(player).filter(c => GetUnitsForPlayer(enemy092)
        .some(v => !IsLeaderUnit(v) && !UnitImmuneToEnemyCapture(v) && UnitArenaOf(game.currentGameState, v.playId) === UnitArenaOf(game.currentGameState, c.playId)));
      if (captors092.length === 0) return null;
      return { type: "budget-select", cardId, player, eligiblePlayIds: captors092.map(u => u.playId), continuation: null } satisfies BudgetSelectPending;
    }
    case "SHD_103": // General Rieekan — "When Played: Choose a friendly unit. …" (himself included).
      return mandatoryTarget(cardId, player, GetUnitsForPlayer(player).map(u => u.playId));
    case "SHD_154": { // Wrecker (Boom!) — "When Played: You may defeat a friendly resource. If you do, deal
                      // 5 damage to a ground unit."
      if (GetPlayer(game.currentGameState, player).resources.length === 0) return null;
      return {
        type: "ability-option", cardId, player, sourcePlayId: playId,
        helperText: "Defeat a friendly resource to deal 5 damage to a ground unit?", yesLabel: "Defeat a resource",
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SHD_171": // Covetous Rivals — "When Played: You may deal 2 damage to a unit with a Bounty."
      return CovetousRivalsOffer(player, null);
    case "SHD_191": // Xanadu Blood — "When Played: You may return another friendly … Underworld unit …"
      return XanaduBloodOffer(player, playId, null);
    case "SHD_192": { // Dryden Vos — "When Played: Choose a captured card guarded by a unit you control.
                      // You may play it for free under your control."
      const captives192 = GetUnitsForPlayer(player).flatMap(u => u.captives ?? []);
      if (captives192.length === 0) return null;
      return optionalTarget(cardId, player, captives192.map(c => c.playId), "Play a captured card you guard for free?", { yesLabel: "Play it" });
    }
    case "SHD_215": { // Smuggler's Starfighter — "When Played: If you control another Underworld unit,
                      // give an enemy unit –3/–0 for this phase."
      const hasUnderworld215 = GetUnitsForPlayer(player).some(u => u.playId !== playId && TraitContains(u.cardId, "Underworld", player, u.playId));
      const enemies215 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (!hasUnderworld215 || enemies215.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies215.map(u => u.playId));
    }
    case "SHD_242": { // Gideon's Light Cruiser — "When Played: If you control Moff Gideon (as a leader or
                      // unit), play a [Villainy] unit that costs 3 or less from your hand or discard
                      // pile for free." Hand cards are played through play-from-hand; discard cards
                      // are chosen by playId.
      if (!PlayerControlsCardWithTitle(player, "Moff Gideon")) return null;
      const fits242 = (id: string) => CardType(id) === "Unit" && CardAspects(id).includes("Villainy") && (CardCost(id) ?? 0) <= 3;
      const handIdx242 = GetHand(player).map((c, i) => ({ c, i })).filter(({ c }) => fits242(c.cardId)).map(({ i }) => i);
      const discard242 = GetPlayer(game.currentGameState, player).discard.filter(c => fits242(c.cardId));
      if (handIdx242.length === 0 && discard242.length === 0) return null;
      if (discard242.length === 0) return { type: "play-from-hand", cardId, player, eligibleHandIndices: handIdx242 } satisfies PlayFromHandPending;
      if (handIdx242.length === 0) return mandatoryTarget("SHD_242_discard", player, discard242.map(c => c.playId));
      return {
        type: "choose-one", cardId, player,
        options: [{ id: "hand", label: "Play one from your hand" }, { id: "discard", label: "Play one from your discard pile" }],
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "SHD_075": { // Covert Strength (Event) — "Heal 2 damage from a unit and give an Experience token to it."
      const units075 = AllUnits();
      if (units075.length === 0) return null;
      return mandatoryTarget(cardId, player, units075.map(u => u.playId));
    }
    case "SHD_127": // Commission (Event) — "Search the top 10 cards of your deck for a Bounty Hunter,
                    // Item, or Transport card, reveal it, and draw it."
      return searchDeck(cardId, player, 10, "draw", { filter: { anyTrait: ["Bounty Hunter", "Item", "Transport"] }, maxChoices: 1 });
    case "SHD_252": // Smuggler's Aid (Event) — "Heal 3 damage from your base."
      HealBaseForPlayer(game.currentGameState, player, 3, game.gameLog, cardId);
      return null;
    case "SEC_111": { // Jar Jar Binks (Mesa Propose…) — "When Played: You may give another friendly
                      // unit +2/+2 for this phase." Never himself, never an enemy.
      const others111 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
      if (others111.length === 0) return null;
      return optionalTarget(cardId, player, others111.map(u => u.playId),
        "Give another friendly unit +2/+2 for this phase?", { yesLabel: "Give +2/+2", sourcePlayId: playId });
    }
    case "HMW_094": { // Sando Aqua Monster — "If you control a Naboo base, you may defeat any number of
                      // ground units with combined power equal to or less than this unit's power."
                      // Either side, leaders and Sando himself included; enemy units immune to
                      // enemy defeat are left out. Choosing none declines. The budget is his power
                      // now, as the offer is made.
      const gs094 = game.currentGameState;
      if (!playId || !TraitContains(GetPlayer(gs094, player).base.cardId, "Naboo", player)) return null;
      const sando094 = GetUnitByPlayId(gs094, playId);
      if (!sando094) return null;
      const pool094 = AllGroundUnits().filter(u => u.controller === player || !UnitImmuneToEnemyDefeat(u));
      return {
        type: "budget-select",
        cardId,
        player,
        eligiblePlayIds: pool094.map(u => u.playId),
        maxTotalPower: Unit.FromInterface(sando094).CurrentPower(),
        sourcePlayId: playId,
        continuation: null,
      } satisfies BudgetSelectPending;
    }
    case "HMW_086": { // N-1 Patroller — "When Played: You may defeat a non-leader unit with 1 or less
                      // remaining HP." Either side; remaining HP, so damage counts.
      const doomed086 = DefeatableNonLeaderUnitsAtOrBelowHp(player, 1);
      if (doomed086.length === 0) return null;
      return optionalTarget(cardId, player, doomed086.map(u => u.playId),
        "Defeat a non-leader unit with 1 or less remaining HP?", { yesLabel: "Defeat" });
    }
    case "HMW_165": { // Commandeered Tour Shuttle — "When Played: You may ready another unit with 3 or
                      // less power." Either side's, never the Shuttle itself.
      const gs165 = GetGame()?.currentGameState;
      if (!gs165) return null;
      const readyable165 = ReadyableUnitsWithPowerAtMost(gs165, 3, playId);
      if (readyable165.length === 0) return null;
      return optionalTarget(cardId, player, readyable165.map(u => u.playId),
        "Ready another unit with 3 or less power?", { yesLabel: "Ready", sourcePlayId: playId });
    }
    case "HMW_153": { // Poacher's Starfighter — "When Played: You may defeat this unit. If you do,
                      // create a Beast token and deal 1 damage to it." Yes is resolved in
                      // applyAbilityOptionEffect.
      if (!playId) return null;
      return {
        type: "ability-option",
        cardId,
        sourcePlayId: playId,
        player,
        helperText: "Defeat this unit to create a Beast token (with 1 damage)?",
        yesLabel: "Defeat",
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "HMW_150": { // Migrate (Event) — "For every 3 resources you control, create a Beast token."
                      // Exhausted resources are still controlled.
      const count150 = Math.floor(GetPlayer(game.currentGameState, player).resources.length / 3);
      for (let i = 0; i < count150; i++) CreateBeast(game.currentGameState, player, game.gameLog, cardId);
      return null;
    }
    case "HMW_122": { // Boga — "When Played/When Defeated: Choose a non-vehicle unit in your discard pile
                      // not named Boga. For this phase, you may play that unit from your discard pile.
                      // It costs 1 resource less." Pure construction; the grant is made on the answer.
      return BogaDiscardPick(player);
    }
    case "HMW_057": { // Boss Lyonie — "When Played: You may choose a token upgrade attached to another
                      // unit. Give another one of those tokens to that unit." Shared with On Attack.
      return BossLyonieOffer(player, playId, null);
    }
    case "HMW_077": { // Boss Nass — "When Played: You may defeat a Shield token on a friendly Gungan
                      // unit." The offer; the swap itself is shared with his On Attack.
      return BossNassOffer(player, null);
    }
    case "SEC_075": { // Knowledge and Defense — Give a unit –2/–2 for this phase. Draw a card.
                      // The draw is its own sentence, so it still happens with no unit to shrink.
      const allUnits075 = AllUnits();
      if (allUnits075.length === 0) {
        DrawCardForPlayer(game.currentGameState, game.gameLog, player);
        return null;
      }
      return mandatoryTarget(cardId, player, allUnits075.map(u => u.playId));
    }
    case "HMW_100": { // Torrent — Give a Weakness token to a unit (2 instead with a Naboo base).
      const allUnits100 = AllUnits();
      if (allUnits100.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits100.map(u => u.playId));
    }
    case "SOR_124": // Tactical Advantage — Give a unit +2/+2 for this phase.
    case "TWI_124": { // Tactical Advantage (TWI reprint)
      const allUnits124 = AllUnits();
      if (allUnits124.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits124.map(u => u.playId));
    }
    case "SOR_187": { // I Had No Choice — Choose up to 2 non-leader units; opponent picks 1 to return to hand; other goes to deck bottom.
      const nonLeaders187 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (nonLeaders187.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: nonLeaders187.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 2,
        continuation: null,
      };
    }
    case "SOR_181": // Jabba the Hutt — When Played: Search top 8 for a TRICK event, draw it.
      return searchDeck(cardId, player, 8, "draw", { filter: { trait: "Trick" }, maxChoices: 1 });
    case "SOR_151": { // Karabast — A friendly unit deals damage equal to damage on it + its power to an enemy unit.
      const friendlyUnits151 = GetUnitsForPlayer(player);
      const enemyUnits151 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (friendlyUnits151.length === 0 || enemyUnits151.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: friendlyUnits151.map(u => u.playId),
        continuation: {
          type: "ability-target",
          cardId: "SOR_151_deal",
          player,
          fromPlayIds: enemyUnits151.map(u => u.playId),
          continuation: null,
        },
      };
    }
    case "SOR_152": { // For a Cause I Believe In — Reveal top 4. Deal 1 damage per Heroism card to enemy base. May discard any; rest return to top.
      const game152 = GetGame();
      if (!game152) return null;
      const pState152 = GetPlayer(game152.currentGameState, player);
      const opponentPlayer152 = player === 1 ? 2 : 1;
      const n152 = Math.min(4, pState152.deck.length);
      if (n152 === 0) return null;
      const slice152 = pState152.deck.slice(-n152);
      const heroismCount = slice152.filter(c => CardAspects(c.cardId).includes("Heroism")).length;
      if (heroismCount > 0) {
        DealDamageToBase(game152.currentGameState, opponentPlayer152, heroismCount);
        game152.gameLog.push(`${CardTitle(cardId)}: revealed ${heroismCount} Heroism card(s) — dealt ${heroismCount} damage to enemy base.`);
      }
      pState152.deck.splice(pState152.deck.length - n152, n152);
      return {
        type: "reveal-discard",
        cardId,
        player,
        revealedCards: slice152.map((c, i) => ({ tempId: `${i}`, cardId: c.cardId })),
        continuation: null,
      } satisfies RevealDiscardPending;
    }
    case "SHD_182": { // Bravado — "Ready a unit." Any unit, either side. (Its cost reduction lives
                      // in card-playability.)
      const allUnits182 = AllUnits();
      if (allUnits182.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits182.map(u => u.playId));
    }
    case "JTL_179": { // Koiogran Turn — "Ready a Fighter or Transport unit with 6 or less power."
                      // Either side; a ready unit is still a legal choice.
      const eligible179 = AllUnits().filter(u =>
        (TraitContains(u.cardId, "Fighter", u.controller, u.playId) || TraitContains(u.cardId, "Transport", u.controller, u.playId))
        && Unit.FromInterface(u).CurrentPower() <= 6);
      if (eligible179.length === 0) return null;
      return mandatoryTarget(cardId, player, eligible179.map(u => u.playId));
    }
    case "JTL_180": { // Piercing Shot — "Defeat all Shield tokens on a unit. Deal 3 damage to that unit."
      const units180 = AllUnits();
      if (units180.length === 0) return null;
      return mandatoryTarget(cardId, player, units180.map(u => u.playId));
    }
    case "SOR_169": { // Keep Fighting — Ready a unit with 3 or less power.
      const eligible169 = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]
        .filter(u => new Unit(u.cardId, u.playId, u.controller).CurrentPower() <= 3);
      if (eligible169.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: eligible169.map(u => u.playId),
        continuation: null,
      };
    }
    case "IC27_135": // reprint of SOR_170
    case "SOR_170": { // Power Failure — Defeat any number of upgrades on a unit.
      const unitsWithUpgrades170 = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]
        .filter(u => u.upgrades.length > 0);
      if (unitsWithUpgrades170.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: unitsWithUpgrades170.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_171": { // Mission Briefing — Choose a player. They draw 2 cards.
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Who draws 2 cards?",
        yesLabel: "You draw 2",
        noLabel: "Opponent draws 2",
        onYes: null,
        continuation: null,
      };
    }
    case "ASH_108": { // Crix Madine — "When Played: You may play a Heroism unit from your hand. It
                      // costs 2 resources less for each arena in which you control the most units."
      const heroism108 = GetHand(player).filter(
        c => CardType(c.cardId) === "Unit" && (CardAspects(c.cardId) ?? []).includes("Heroism"),
      );
      if (heroism108.length === 0) return null;
      const discount108 = ArenasWhereYouControlTheMostUnits(player) * 2;
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: discount108 === 0
          ? "Play a Heroism unit from your hand?"
          : `Play a Heroism unit from your hand for ${discount108} less?`,
        yesLabel: "Play unit",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId, player } satisfies PlayFromHandPending,
        continuation: null,
      };
    }
    case "ASH_148": { // Ninth Sister — "When Played: An opponent discards a card from their hand.
                      // You may deal damage equal to its cost divided as you choose among any
                      // number of units." The OPPONENT picks which card to lose.
      const opponent148 = GetOtherPlayer(player);
      if (GetHand(opponent148).length === 0) return null;
      return {
        type: "discard-from-hand",
        targetPlayer: opponent148,
        count: 1,
        thenSpreadDamageEqualToCostFor: player,
        continuation: null,
      } satisfies DiscardFromHandPending;
    }
    case "JTL_201": { // Ahsoka Tano (Chasing Whispers) — "An opponent discards a card from their hand.
                      // If it's a unit, you may exhaust a unit." The opponent picks the card.
      const opponent201 = GetOtherPlayer(player);
      if (GetHand(opponent201).length === 0) return null;
      return {
        type: "discard-from-hand",
        targetPlayer: opponent201,
        count: 1,
        thenMayExhaustIfUnitFor: player,
        continuation: null,
      } satisfies DiscardFromHandPending;
    }
    case "ASH_133": // Trask Walker — the same ability on both its triggers.
      return buildTraskWalkerChoice(player);
    case "IC27_136": // reprint of SOR_172
    case "SOR_172": { // Open Fire — Deal 4 damage to a unit.
      const allUnits172 = AllUnits();
      if (allUnits172.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits172.map(u => u.playId));
    }
    case "SHD_076": { // Unexpected Escape — "Exhaust a unit. You may rescue a captured card guarded
                      // by that unit." The rescue offer is built once the unit is known.
      const allUnits076 = AllUnits();
      if (allUnits076.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits076.map(u => u.playId));
    }
    case "SHD_180": { // Detention Block Rescue — deal 3 damage to a unit, 6 if it guards captives.
                      // (Amount is decided by the chosen target's captives.)
      const allUnits180 = AllUnits();
      if (allUnits180.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits180.map(u => u.playId));
    }
    case "ASH_067": { // Get Lost — Defeat an upgraded non-leader unit. A Shield token is an
                      // upgrade, so a unit carrying only a Shield is a legal target. Either
                      // player's units qualify; the text names no controller.
      const upgraded067 = AllUnits().filter(
        u => !Unit.FromInterface(u).IsLeader() && u.upgrades.length > 0,
      );
      if (upgraded067.length === 0) return null;
      return mandatoryTarget(cardId, player, upgraded067.map(u => u.playId));
    }
    case "ASH_138": { // Turning the Tide — Choose a unit. Deal 1 damage to it for each friendly
                      // unit. Any unit is a legal target; the count is taken at resolution.
      const allUnits138 = AllUnits();
      if (allUnits138.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits138.map(u => u.playId));
    }
    case "SOR_173": { // Bombing Run — Choose an arena. Deal 3 damage to each unit in that arena.
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Choose an arena: Ground (Yes) or Space (No)?",
        yesLabel: "Ground",
        noLabel: "Space",
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_216": { // Disarm — Give an enemy unit –4/–0 for this phase.
      const enemyUnits216 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemyUnits216.length === 0) return null;
      return mandatoryTarget(cardId, player, enemyUnits216.map(u => u.playId));
    }
    case "SOR_223": { // Don't Get Cocky — Choose a unit, reveal cards one at a time until stop/7.
      const allUnits223 = AllUnits();
      if (allUnits223.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits223.map(u => u.playId));
    }
    case "IC27_175": // reprint of SOR_217
    case "SOR_217": { // Shoot First — Attack with a unit. It gets +1/+0 and deals damage first.
      const readyFriendly217 = GetUnitsForPlayer(player, true);
      if (readyFriendly217.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: readyFriendly217.map(u => u.playId),
        continuation: null,
      };
    }
    case "LOF_128": { // Protect the Pod — "A friendly non-Vehicle unit deals damage equal to its
                      // remaining HP to an enemy unit."
      const opponent128 = player === 1 ? 2 : 1;
      if (GetUnitsForPlayer(opponent128).length === 0) return null; // no enemy unit to damage
      return chooseFriendlyForPowerDamage("LOF_128", player, {
        filter: u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId),
      });
    }
    case "JTL_156": { // Trench Run — "Attack with a Fighter unit. For this attack, it gets +4/+0 and
                      // gains: 'On Attack: Discard 2 cards from the defending player's deck. Deal
                      // unpreventable damage equal to the difference in the discarded cards' costs
                      // to this unit.'"
      const fighters156 = GetUnitsForPlayer(player, true)
        .filter(u => TraitContains(u.cardId, "Fighter", u.controller, u.playId));
      if (fighters156.length === 0) return null;
      return mandatoryTarget(cardId, player, fighters156.map(u => u.playId));
    }
    case "JTL_177": { // Stay on Target — "Attack with a Vehicle unit. For this attack, it gets +2/+0
                      // and gains: 'When this unit deals damage to a base: Draw a card.'"
      const vehicles177 = GetUnitsForPlayer(player, true)
        .filter(u => TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      if (vehicles177.length === 0) return null;
      return mandatoryTarget(cardId, player, vehicles177.map(u => u.playId));
    }
    case "SOR_220": // Surprise Strike (SOR)
    case "SHD_231": { // Surprise Strike (SHD) — Attack with a unit. It gets +3/+0 for this attack.
      const readyFriendly220 = GetUnitsForPlayer(player, true);
      if (readyFriendly220.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: readyFriendly220.map(u => u.playId),
        continuation: null,
      };
    }
    case "SOR_221": { // Outmaneuver — Choose an arena. Exhaust each unit in that arena.
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Choose an arena: Ground (Yes) or Space (No)?",
        yesLabel: "Ground",
        noLabel: "Space",
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_240": { // Fleet Lieutenant — When Played: You may attack with a unit. Rebels get +2/+0.
      const readyFriendly240 = GetUnitsForPlayer(player, true);
      if (readyFriendly240.length === 0) return null;
      return {
        type: "ability-option",
        player: player,
        cardId,
        sourcePlayId: playId,
        helperText: "Attack with a unit? Rebel units get +2/+0.",
        yesLabel: "Attack",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId,
          player,
          fromPlayIds: readyFriendly240.map(u => u.playId),
          continuation: null,
        },
        continuation: null,
      };
    }
    case "TWI_193": { // R2-D2 (Full of Solutions) — You may discard a card. If you do, search top 3 and draw a card.
      const pState193 = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      if (pState193.hand.length === 0) return null;
      const deckSearchCont193 = searchDeck(cardId, player, 3, "draw", { maxChoices: 1, dontReveal: true });
      if (!deckSearchCont193) return null;
      return {
        type: "ability-option",
        player: player,
        cardId: "TWI_193",
        sourcePlayId: playId,
        helperText: "Discard a card from your hand to search the top 3 cards of your deck and draw a card?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: {
          type: "discard-from-hand",
          targetPlayer: player,
          count: 1,
          continuation: deckSearchCont193,
        },
        continuation: null,
      };
    }
    case "IC27_186": // reprint of SOR_236
    case "SOR_236": // R2-D2 — When Played/On Attack: Scry 1.
      return searchDeck(cardId, player, 1, "scry");
    case "SOR_238": // C-3PO — When Played/On Attack: choose a number, then look at the top card.
    case "IC27_188": // reprint of SOR_238
      return buildC3poNumberChoice(cardId, player, null);
    case "SOR_031": // Inferno Four — When Played/When Defeated: Look at top 2, put any on bottom, rest on top.
      return searchDeck(cardId, player, 2, "scry");
    case "IC27_068": // Devastator — "When Played: Search the top 5 cards of your deck for a Villainy
                     // unit that costs 12 or less and play it for free."
      return searchDeck(cardId, player, 5, "play", { filter: { type: "Unit", aspect: "Villainy", maxCost: 12 }, maxChoices: 1, costModifier: "free" });
    case "LOF_100": // Kelleran Beq — Search the top 7 cards of your deck for a unit, reveal it, and play it. It costs 3 resources less.
      return searchDeck(cardId, player, 7, "play", { filter: { type: "Unit" }, maxChoices: 1, costModifier: -3 });
    case "SOR_228": // Viper Probe Droid — When Played: Look at an opponent's hand.
    case "SEC_239": // reprint of SOR_228
    {
      const opponent228: PlayerId = player === 1 ? 2 : 1;
      return {
        type: "peek-hand",
        peekingPlayer: player,
        targetPlayer: opponent228,
        mustDiscard: false,
        continuation: null,
      } satisfies PeekHandPending;
    }
    case "JTL_208": { // Never Tell Me the Odds — "Discard 3 cards from an opponent's deck and 3 cards
                      // from your deck. Deal damage to a unit equal to the number of cards with an
                      // odd cost discarded this way." A card with no cost counts as 0 (even).
      const gs208 = game.currentGameState;
      const discarded208 = [
        ...DiscardFromTopOfDeck(gs208, GetOtherPlayer(player), 3, game.gameLog, cardId),
        ...DiscardFromTopOfDeck(gs208, player, 3, game.gameLog, cardId),
      ];
      const odd208 = discarded208.filter(id => (CardCost(id) ?? 0) % 2 === 1).length;
      game.gameLog.push(`${CardTitle(cardId)}: ${odd208} odd-cost card(s) discarded.`);
      const units208 = AllUnits();
      if (odd208 === 0 || units208.length === 0) return null;
      return {
        type: "ability-target",
        cardId,
        player,
        fromPlayIds: units208.map(u => u.playId),
        amount: odd208,
        helperText: `Deal ${odd208} damage to a unit`,
        continuation: null,
      } satisfies AbilityTargetPending;
    }
    case "JTL_207": { // Jam Communications — "Look at an opponent's hand and discard an event from it."
                      // With no event there you still look.
      const opponent207 = GetOtherPlayer(player);
      const hand207 = GetHand(opponent207);
      if (hand207.length === 0) return null;
      const hasEvent207 = hand207.some(c => CardType(c.cardId) === "Event");
      return {
        type: "peek-hand",
        peekingPlayer: player,
        targetPlayer: opponent207,
        mustDiscard: hasEvent207,
        ...(hasEvent207 ? { discardFilter: "event" as const } : {}),
        continuation: null,
      } satisfies PeekHandPending;
    }
    case "SOR_201": { // Bodhi Rook — When Played: Look at an opponent's hand and discard a non-unit card from it.
      const opponent201: PlayerId = player === 1 ? 2 : 1;
      const hand201 = player === 1 ? game.currentGameState.player2.hand : game.currentGameState.player1.hand;
      const hasNonUnit = hand201.some(c => CardType(c.cardId) !== "Unit");
      if (!hasNonUnit) return null;
      return {
        type: "peek-hand",
        peekingPlayer: player,
        targetPlayer: opponent201,
        mustDiscard: true,
        discardFilter: "non-unit",
        continuation: null,
      } satisfies PeekHandPending;
    }
    // ASH_220 Remnant Lookouts / SHD_184 Bazine Netal — "When Played: Look at an opponent's hand.
    // You may discard a card from it. If you do, they draw a card."
    case "ASH_220":
    case "SHD_184": {
      const opponent220: PlayerId = player === 1 ? 2 : 1;
      const hand220 = player === 1 ? game.currentGameState.player2.hand : game.currentGameState.player1.hand;
      if (hand220.length === 0) return null;
      return {
        type: "peek-hand",
        peekingPlayer: player,
        targetPlayer: opponent220,
        mustDiscard: true,
        optionalDiscard: true,
        thenDrawForTarget: true,
        continuation: null,
      } satisfies PeekHandPending;
    }
    case "SOR_200": { // Spark of Rebellion (Event) — Look at an opponent's hand and discard a card from it.
      const opponent200: PlayerId = player === 1 ? 2 : 1;
      const hand200 = player === 1 ? game.currentGameState.player2.hand : game.currentGameState.player1.hand;
      if (hand200.length === 0) return null;
      return {
        type: "peek-hand",
        peekingPlayer: player,
        targetPlayer: opponent200,
        mustDiscard: true,
        continuation: null,
      } satisfies PeekHandPending;
    }
    case "SOR_186": { // No Good to Me Dead — Exhaust a unit; it can't ready this round.
      const allUnits186 = AllUnits();
      if (allUnits186.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits186.map(u => u.playId));
    }
    case "SOR_174": { // Smoke and Cinders — Each player discards all but 2 cards.
      const gs174 = game.currentGameState;
      const p1Hand174 = gs174.player1.hand.length;
      const p2Hand174 = gs174.player2.hand.length;
      const p1Count = Math.max(0, p1Hand174 - 2);
      const p2Count = Math.max(0, p2Hand174 - 2);
      const p2Pending174: DiscardFromHandPending | null = p2Count > 0
        ? { type: "discard-from-hand", targetPlayer: 2, count: p2Count, continuation: null }
        : null;
      if (p1Count > 0) {
        return { type: "discard-from-hand", targetPlayer: 1, count: p1Count, continuation: p2Pending174 } satisfies DiscardFromHandPending;
      }
      return p2Pending174;
    }
    case "SOR_167": { // Force Throw — Choose a player to discard a card; if Force unit, may deal damage = discarded cost.
      const opp167: PlayerId = player === 1 ? 2 : 1;
      const hasForce167 = PlayerHasUnitWithTraitInPlay(player, "Force");
      const oppDiscard: DiscardFromHandPending = {
        type: "discard-from-hand",
        targetPlayer: opp167,
        count: 1,
        forceThrowControllerPlayer: hasForce167 ? player : undefined,
        continuation: null,
      };
      const selfDiscard: DiscardFromHandPending = {
        type: "discard-from-hand",
        targetPlayer: player,
        count: 1,
        forceThrowControllerPlayer: hasForce167 ? player : undefined,
        continuation: null,
      };
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Choose a player to discard a card from their hand.",
        yesLabel: `Opponent (Player ${opp167}) discards`,
        noLabel: `You (Player ${player}) discard`,
        onYes: oppDiscard,
        continuation: selfDiscard,
      } satisfies AbilityOptionPending;
    }
    case "SOR_051": { // Luke Skywalker — Give an enemy unit –3/–3 (or –6/–6 if friendly died this phase).
      const enemies051 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies051.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies051.map(u => u.playId));
    }
    case "SOR_234": { // Maximum Firepower — step 1: pick first friendly Imperial unit.
      const imperials234 = GetUnitsForPlayer(player)
        .filter(u => TraitContains(u.cardId, "Imperial", player, u.playId));
      if (imperials234.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "SOR_234",
        player,
        fromPlayIds: imperials234.map(u => u.playId),
        continuation: null,
      };
    }
    case "IC27_185": // reprint of SOR_233
    case "SOR_233": { // I Am Your Father — Deal 7 damage to an enemy unit unless its controller says 'no.'
      const enemies233 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies233.length === 0) return null;
      return mandatoryTarget(cardId, player, enemies233.map(u => u.playId));
    }
    case "SOR_199": { // Bamboozle — Exhaust a unit and return each upgrade on it to its owner's hand.
      const allUnits199 = AllUnits();
      if (allUnits199.length === 0) return null;
      return mandatoryTarget(cardId, player, allUnits199.map(u => u.playId));
    }
    case "SOR_037": // Academy Defense Walker — handled auto in resolveWhenPlayedTrigger
      return null;
    case "SOR_038": // Count Dooku (Darth Tyranus) — You may defeat a unit with 4 or less remaining HP.
    case "C24_001": { // reprint
      const eligible038 = AllUnits().filter(u => Unit.FromInterface(u).CurrentHP() <= 4);
      if (eligible038.length === 0) return null;
      return optionalTarget(cardId, player, eligible038.map(u => u.playId),
        "Defeat a unit with 4 or less remaining HP?");
    }
    case "SOR_050": { // The Ghost — When Played: You may give a Shield token to another SPECTRE unit.
      const spectres050 = GetUnitsForPlayer(player)
        .filter(u => u.playId !== playId && TraitContains(u.cardId, "Spectre", player, u.playId));
      if (spectres050.length === 0) return null;
      return optionalTarget(cardId, player, spectres050.map(u => u.playId),
        "Give a Shield token to another Spectre unit?",
        { yesLabel: "Give Shield", sourcePlayId: playId });
    }
    case "SEC_186": { // Garindan — Name a card, then look at an opponent's hand and discard a card
                      // with that name. The look/discard is chained from the naming handler, which
                      // is the first point that knows which name was picked.
      return {
        type: "ability-target",
        cardId: "SEC_186",
        sourcePlayId: playId,
        player,
        helperText: "You may discard a card from your opponent's hand with that name.",
        fromPlayIds: [],   // any card title is valid; the UI renders fromChoices
        fromChoices: AllCardTitles(),
        continuation: null,
      };
    }
    case "SOR_062": { // Regional Governor — Name a card; opponents can't play it while this unit is in play.
      return {
        type: "ability-target",
        cardId: "SOR_062",
        sourcePlayId: playId,
        player,
        helperText: "Opponents can't play that card while Regional Governor is in play.",
        fromPlayIds: [],   // any card ID is valid; UI uses fromChoices for display
        fromChoices: AllCardTitles(),
        continuation: null,
      };
    }
    case "SOR_068": // Cargo Juggernaut (Lom Pyke) — handled auto in resolveWhenPlayedTrigger
      return null;
    case "SOR_090": { // Devastator — You may deal damage to a unit equal to the number of resources you control.
      const gs090 = game.currentGameState;
      const resourceCount090 = (player === 1 ? gs090.player1 : gs090.player2).resources.length;
      if (resourceCount090 === 0) return null;
      const allUnits090 = AllUnits();
      if (allUnits090.length === 0) return null;
      return optionalTarget(cardId, player, allUnits090.map(u => u.playId),
        `Deal ${resourceCount090} damage to a unit?`);
    }
    case "SOR_097": { // Admiral Ackbar — When Played: You may deal damage to a unit equal to the number of units you control in its arena.
      const allUnits097 = AllUnits();
      if (allUnits097.length === 0) return null;
      return optionalTarget(cardId, player, allUnits097.map(u => u.playId),
        "Deal damage to a unit equal to the number of units you control in its arena?");
    }
    case "SOR_101": { // Rogue Squadron Skirmisher — Return a unit costing 2 or less from your discard to your hand.
      const gs101 = game.currentGameState;
      const pState101 = player === 1 ? gs101.player1 : gs101.player2;
      const eligible101 = pState101.discard.filter(
        d => CardType(d.cardId) === "Unit" && (CardCost(d.cardId) ?? 0) <= 2
      );
      if (eligible101.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId,
        player,
        maxCount: 1,
        eligiblePlayIds: eligible101.map(d => d.playId),
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "SOR_099": { // Home One — You may return a friendly non-leader ground unit to hand; if you do, draw a card.
      const game099 = GetGame();
      if (!game099) return null;
      const groundArena099 = player === 1 ? game099.currentGameState.player1.groundArena : game099.currentGameState.player2.groundArena;
      const friendlyNonLeaderGround099 = groundArena099.filter(u => !IsLeaderUnit(u));
      if (friendlyNonLeaderGround099.length === 0) return null;
      return optionalTarget(cardId, player, friendlyNonLeaderGround099.map(u => u.playId),
        "Return a friendly non-leader ground unit to hand?",
        { yesLabel: "Return" });
    }
    case "SOR_102": { // Home One — Play a [Heroism] unit from your discard pile. It costs [3 resources] less.
      const game102 = GetGame();
      if (!game102) return null;
      const gs102 = game102.currentGameState;
      const playerState102 = player === 1 ? gs102.player1 : gs102.player2;
      const readyResources102 = playerState102.resources.filter(r => r.ready).length;
      const eligible102 = playerState102.discard.filter(d => {
        if (CardType(d.cardId) !== "Unit") return false;
        if (!CardAspects(d.cardId)?.includes("Heroism")) return false;
        const effectiveCost = Math.max(0, CardCost(d.cardId) + aspectPenalty(gs102, player, d.cardId) - 3);
        return effectiveCost <= readyResources102;
      });
      if (eligible102.length === 0) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Play a Heroism unit from your discard pile? (costs 3 less)",
        yesLabel: "Play",
        noLabel: "Skip",
        onYes: {
          type: "return-from-discard",
          cardId,
          player,
          maxCount: 1,
          eligiblePlayIds: eligible102.map(d => d.playId),
          continuation: null,
        } satisfies ReturnFromDiscardPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "JTL_121": { // Salvage — "Play a Vehicle unit from your discard pile (paying its cost). Then,
                      // deal 1 damage to it." Only Vehicles you can afford are offered.
      const gs121 = game.currentGameState;
      const pState121 = GetPlayer(gs121, player);
      const eligible121 = pState121.discard.filter(d =>
        CardType(d.cardId) === "Unit"
        && TraitContains(d.cardId, "Vehicle", player)
        && playCost(gs121, player, d.cardId) <= spendableFor(gs121, player));
      if (eligible121.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId,
        player,
        maxCount: 1,
        eligiblePlayIds: eligible121.map(d => d.playId),
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "SHD_094": { // Palpatine's Return — "Play a unit from your discard pile. It costs 6
                      // resources less. If it's a Force unit, it costs 8 resources less instead."
      const gs094 = game.currentGameState;
      const pState094 = player === 1 ? gs094.player1 : gs094.player2;
      const ready094 = pState094.resources.filter(r => r.ready).length;
      const eligible094 = pState094.discard.filter(d => {
        if (CardType(d.cardId) !== "Unit") return false;
        return palpatinesReturnCost(gs094, player, d.cardId) <= ready094;
      });
      if (eligible094.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId,
        player,
        maxCount: 1,
        eligiblePlayIds: eligible094.map(d => d.playId),
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "TWI_189": { // Unnatural Life — "Play a unit that was defeated this phase from your discard
                      // pile. It costs 2 resources less and enters play ready. At the start of the
                      // regroup phase, defeat it."
      const eligible189 = DefeatedThisPhaseDiscardUnitsAtDiscount(game.currentGameState, player, 2);
      if (eligible189.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "TWI_189",
        player,
        maxCount: 1,
        eligiblePlayIds: eligible189,
        costReduction: 2,
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "HMW_204": { // Nightbrother (Maul's Gauntlet) — "You may play a unit from your discard pile.
                      // It costs 3 resources less and enters play ready. At the start of the next
                      // regroup phase, defeat it." An empty selection is the "you may" decline; an
                      // offer is only made for units the player can actually pay for at -3.
      const eligible204 = DiscardUnitsPlayableAtDiscount(game.currentGameState, player, 3);
      if (eligible204.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "HMW_204",
        player,
        maxCount: 1,
        eligiblePlayIds: eligible204,
        costReduction: 3,
        continuation: null,
      } satisfies ReturnFromDiscardPending;
    }
    case "SOR_086": // Gladiator Star Destroyer — Give a unit Sentinel for this phase.
    case "HMW_246": { // Pyke Sarisa — same text.
      const all086 = AllUnits();
      if (all086.length === 0) return null;
      return mandatoryTarget(cardId, player, all086.map(u => u.playId));
    }
    case "SOR_140": { // SpecForce Soldier — A unit loses Sentinel for this phase.
      const all140 = AllUnits();
      if (all140.length === 0) return null;
      return mandatoryTarget(cardId, player, all140.map(u => u.playId));
    }
    case "SOR_148": // Guerilla Attack Pod — handled auto in resolveWhenPlayedTrigger
      return null;
    case "SOR_183": { // Bounty Hunter Crew (Han Solo) — Return an event from a discard pile to its owner's hand.
      const gs183 = game.currentGameState;
      const events183 = [
        ...gs183.player1.discard.filter(d => CardType(d.cardId) === "Event"),
        ...gs183.player2.discard.filter(d => CardType(d.cardId) === "Event"),
      ];
      if (events183.length === 0) return null;
      return {
        type: "ability-option",
        cardId,
        player,
        helperText: "Return an event from a discard pile to its owner's hand?",
        yesLabel: "Return",
        noLabel: "Skip",
        onYes: {
          type: "return-from-discard",
          cardId,
          player,
          maxCount: 1,
          eligiblePlayIds: events183.map(d => d.playId),
          continuation: null,
        } satisfies ReturnFromDiscardPending,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "SOR_197": { // Lando Calrissian (Responsible Businessman) — Return up to 2 friendly resources to hand.
      const gs197 = game.currentGameState;
      const friendlyResources197 = (player === 1 ? gs197.player1 : gs197.player2).resources;
      if (friendlyResources197.length === 0) return null;
      return {
        type: "give-xp-multiple",
        cardId,
        player,
        maxCount: 2,
        eligiblePlayIds: friendlyResources197.map(r => r.playId),
        continuation: null,
      } satisfies GiveXpMultiplePending;
    }
    case "SOR_209": { // Pirated Starfighter (Kylo Ren) — Return a friendly non-leader unit to its owner's hand.
      const friendlyNonLeaders209 = GetUnitsForPlayer(player).filter(u => !IsLeaderUnit(u));
      if (friendlyNonLeaders209.length === 0) return null;
      return mandatoryTarget(cardId, player, friendlyNonLeaders209.map(u => u.playId));
    }
    case "SOR_058": // Vigilance — Choose two, in any order (Discard 6 / Heal 5 base / Defeat ≤3HP / Give Shield)
      return {
        type: "choose-aspect-effect",
        cardId,
        player,
        remainingEffects: ["mill_6_opponent_deck", "heal_5_base", "defeat_unit_3hp", "give_shield"],
        continuation: null,
      } satisfies ChooseAspectEffectPending;
    case "SOR_107": // Command — Choose two, in any order (Give 2XP / Power damage / Play as resource / Return from discard)
      return {
        type: "choose-aspect-effect",
        cardId,
        player,
        remainingEffects: ["give_2_xp", "power_damage_enemy", "play_as_resource", "return_from_discard"],
        continuation: null,
      } satisfies ChooseAspectEffectPending;
    case "SOR_155": // Aggression — Choose two, in any order (Draw / Defeat upgrades / Ready ≤3 power / Deal 4 damage)
      return {
        type: "choose-aspect-effect",
        cardId,
        player,
        remainingEffects: ["draw_card", "defeat_upgrades", "ready_unit_3pow", "deal_4_damage"],
        continuation: null,
      } satisfies ChooseAspectEffectPending;
    case "SOR_203": // Cunning — Choose two, in any order (Bounce ≤4 power / +4/+0 / Exhaust 2 / Random discard)
      return {
        type: "choose-aspect-effect",
        cardId,
        player,
        remainingEffects: ["bounce_unit_4pow", "buff_4_attack", "exhaust_2_units", "random_discard"],
        continuation: null,
      } satisfies ChooseAspectEffectPending;
    default:
      return null;
  }
}

/**
 * ASH_133 Trask Walker — "When Played/On Attack: Choose a unit in your discard pile that costs 7
 * or less. Either put that card on the bottom of your deck and heal 3 damage from your base or
 * return it to your hand."
 *
 * One builder for both triggers. The mode choice comes AFTER the card is chosen, so it is built
 * in the target handler rather than chained here.
 */
export function buildTraskWalkerChoice(
  player: PlayerId,
  continuation: PendingResolution | null = null,
): ReturnFromDiscardPending | null {
  const game = GetGame();
  if (!game) return null;
  const eligible = GetPlayer(game.currentGameState, player).discard.filter(
    // A card with no cost entry in the generated data costs 0 (Porg, the tokens), so the
    // fallback must be 0 — `?? 99` would silently make every 0-cost unit ineligible.
    c => CardType(c.cardId) === "Unit" && (CardCost(c.cardId) ?? 0) <= 7,
  );
  if (eligible.length === 0) return null;
  return {
    type: "return-from-discard",
    cardId: "ASH_133",
    player,
    maxCount: 1,
    eligiblePlayIds: eligible.map(c => c.playId),
    continuation,
  };
}

/**
 * TWI_048 Obi-Wan's Aethersprite — "When Played/On Attack: You may deal 1 damage to this unit and
 * 2 damage to another SPACE unit." One builder for both triggers. The self-damage is part of the
 * same "may", so declining spares the Aethersprite too, and with no other space unit in play there
 * is nothing to offer at all.
 */
export function buildAethersprite(
  player: PlayerId,
  selfPlayId: string,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const others = AllSpaceUnits().filter(u => u.playId !== selfPlayId);
  if (others.length === 0) return continuation;
  return {
    type: "ability-option",
    cardId: "TWI_048",
    player,
    sourcePlayId: selfPlayId,
    helperText: "Deal 1 damage to this unit and 2 damage to another space unit?",
    yesLabel: "Deal damage",
    noLabel: "Skip",
    onYes: {
      type: "ability-target",
      cardId: "TWI_048",
      player,
      sourcePlayId: selfPlayId,
      fromPlayIds: others.map(u => u.playId),
      continuation,
    },
    continuation,
  };
}

/**
 * ASH_127 The Twins — "When Played/On Attack: You may give ANOTHER friendly unit Sentinel for this
 * phase." One builder for both triggers; with no other friendly unit there is nothing to offer.
 */
export function buildTwinsSentinel(
  player: PlayerId,
  selfPlayId: string,
  continuation: PendingResolution | null = null,
): PendingResolution | null {
  const others = GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId);
  if (others.length === 0) return null;
  return optionalTarget("ASH_127", player, others.map(u => u.playId),
    "Give another friendly unit Sentinel for this phase?", { yesLabel: "Give Sentinel", continuation });
}


// ---------------------------------------------------------------------------------------------------
// Shared "When Played / On Attack / When Defeated" offers — one body, three entry points.
// ---------------------------------------------------------------------------------------------------

/**
 * LAW_178 Persecutor — "Choose an arena. You may deal 3 damage to each unit in that arena." The choice is
 * the arena, with a third option for declining the "may".
 */
export function law178Offer(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  if (AllUnits().length === 0) return continuation;
  return {
    type: "choose-one",
    cardId: "LAW_178",
    player,
    options: [
      { id: "Ground", label: "Deal 3 damage to each unit in the ground arena" },
      { id: "Space", label: "Deal 3 damage to each unit in the space arena" },
      { id: "none", label: "Don't deal damage" },
    ],
    continuation,
  } satisfies ChooseOnePending;
}

/**
 * LAW_191 Arvel Skeen — "You may defeat a Credit token (belonging to any player). If you do, deal 1 damage to
 * a unit or base." Only players who hold a Credit are offered.
 */
export function law191Offer(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const options = ([1, 2] as PlayerId[])
    .filter(p => (GetPlayer(game.currentGameState, p).supplemental.creditTokens ?? 0) > 0)
    .map(p => ({ id: `p${p}`, label: p === player ? "Defeat one of your Credit tokens" : "Defeat one of your opponent's Credit tokens" }));
  if (options.length === 0) return continuation;
  options.push({ id: "none", label: "Don't defeat a Credit token" });
  return { type: "choose-one", cardId: "LAW_191_credit", player, options, continuation } satisfies ChooseOnePending;
}

/** LAW_195 Overcharged Transport — "You may defeat an upgrade attached to a space unit." */
export function law195Offer(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const upgrades = AllUnits()
    .filter(u => UnitArenaOf(game.currentGameState, u.playId) === "Space")
    .flatMap(u => u.upgrades
      .filter(up => !(UpgradeImmuneToEnemyAbilities(up.cardId) && u.controller !== player))
      .map(up => up.playId));
  if (upgrades.length === 0) return continuation;
  return optionalTarget("LAW_195", player, upgrades, "Defeat an upgrade attached to a space unit?", { yesLabel: "Defeat upgrade", continuation });
}

/** LAW_224 Liberty — "Exhaust an enemy unit and return all upgrades on it that cost 4 or less to their owners' hands." */
export function law224Offer(player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  const enemies = GetUnitsForPlayer(GetOtherPlayer(player));
  if (enemies.length === 0) return continuation;
  return mandatoryUnitTarget("LAW_224", player, enemies.map(u => u.playId), continuation);
}

/** LAW_185 Ben Solo — "Ready another friendly unit. It can't be attacked this phase." */
export function law185Offer(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): PendingResolution | null {
  const others = GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId);
  if (others.length === 0) return continuation;
  return mandatoryUnitTarget("LAW_185", player, others.map(u => u.playId), continuation);
}

function discloseOffer(cardId: string, player: PlayerId, needs: string[], helperText: string): AbilityOptionPending {
  return {
    type: "ability-option", cardId, player, helperText, yesLabel: "Disclose", noLabel: "Skip",
    onYes: { type: "play-from-hand", cardId, player, discloseNeeds: needs, continuation: null }, continuation: null,
  };
}

/** SEC_211 Faith in Your Friends — "Then, you may disclose CunningCunningCunningHeroismHeroism." */
export function faithInYourFriendsOffer(player: PlayerId): AbilityOptionPending | null {
  const needs = ["Cunning", "Cunning", "Cunning", "Heroism", "Heroism"];
  return CanDisclose(player, needs) ? discloseOffer("SEC_211", player, needs, "Disclose to create 2 Spy tokens?") : null;
}

/** TS26_38 Dooku's Solar Sailer — "If a base was healed this phase, give an Experience token to another Separatist unit." */
export function solarSailerXp(player: PlayerId, selfPlayId: string | undefined, continuation: PendingResolution | null): PendingResolution | null {
  const game = GetGame();
  if (!game?.currentGameState.currentEffects.some(e => e.cardId === BASE_HEALED_THIS_PHASE)) return continuation;
  const targets = AllUnits().filter(u => u.playId !== selfPlayId && TraitContains(u.cardId, "Separatist", u.controller, u.playId));
  return targets.length === 0 ? continuation : mandatoryTarget("TS26_38", player, targets.map(u => u.playId), continuation);
}

/** TS26_61 Encircle — whether `captor` has an enemy non-leader unit in its arena to capture. */
function prisonerCaptorHasVictim(captor: Unit): boolean {
  const game = GetGame()!.currentGameState;
  const arena = UnitArenaOf(game, captor.playId);
  return GetUnitsForPlayer(GetOtherPlayer(captor.controller)).some(u => !IsLeaderUnit(u) && UnitArenaOf(game, u.playId) === arena);
}

/** SEC_131 Let's Talk — the next friendly unit in the queue that has something to capture picks its prey. */
export function buildCaptureRound(game: GameState, player: PlayerId, captorIds: string[], continuation: PendingResolution | null): PendingResolution | null {
  for (let i = 0; i < captorIds.length; i++) {
    const captor = GetUnitByPlayId(game, captorIds[i]);
    if (!captor) continue;
    const arena = UnitArenaOf(game, captor.playId);
    const prey = GetUnitsForPlayer(GetOtherPlayer(player)).filter(u => !IsLeaderUnit(u) && UnitArenaOf(game, u.playId) === arena);
    if (prey.length === 0) continue;
    return { ...mandatoryTarget("SEC_131", player, prey.map(u => u.playId), continuation), sourcePlayId: captor.playId,
      damageChain: { queue: captorIds.slice(i + 1), hit: [] } };
  }
  return continuation;
}

/** ASH_039 Baylan Skoll — an Advantage token if an enemy base was damaged, a may-exhaust if a friendly upgrade was defeated. */
export function baylanRewards(game: GameState, player: PlayerId, continuation: PendingResolution | null): PendingResolution | null {
  let chain = continuation;
  const ready = AllUnits().filter(u => u.ready);
  if (ready.length > 0 && game.currentEffects.some(e => e.cardId === UPGRADE_DEFEATED_THIS_PHASE && e.affectedPlayer === player)) {
    chain = optionalTarget("ASH_039_exhaust", player, ready.map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust", continuation: chain });
  }
  const units = AllUnits();
  if (units.length > 0 && game.roundState.baseDamagedThisPhase.some(e => e.target === GetOtherPlayer(player))) {
    chain = mandatoryTarget("ASH_039", player, units.map(u => u.playId), chain);
  }
  return chain;
}

/** TS26_31 Chaotic Diversion — "Give a Shield token to a friendly unit." */
export function buildDiversionShield(player: PlayerId): PendingResolution | null {
  const mine = GetUnitsForPlayer(player);
  return mine.length === 0 ? null : mandatoryTarget("TS26_31_shield", player, mine.map(u => u.playId));
}

/** LOF_043 — "An opponent chooses a unit they control. Defeat that unit." */
export function buildPlagueisSacrifice(player: PlayerId): PendingResolution | null {
  const foe = GetOtherPlayer(player);
  const theirs = GetUnitsForPlayer(foe);
  return theirs.length === 0 ? null : mandatoryTarget("LOF_043_sacrifice", foe, theirs.map(u => u.playId));
}

/** SEC_053 One in a Million — units whose power and remaining HP both equal your ready resources. */
export function oneInAMillionTargets(game: GameState, cardId: string, player: PlayerId): PendingResolution | null {
  const ready = GetPlayer(game, player).resources.filter(r => r.ready).length;
  const targets = AllUnits().filter(u => Unit.FromInterface(u).CurrentPower() === ready && Unit.FromInterface(u).CurrentHP() === ready);
  return targets.length === 0 ? null : mandatoryTarget("SEC_053", player, targets.map(u => u.playId));
}

/** ASH_104 Dathomiri Magicks — one of up to 3 cheap non-Vehicle units from your discard pile. */
export function dathomiriPick(game: GameState, player: PlayerId, remaining: number): PendingResolution | null {
  if (remaining <= 0) return null;
  const options = GetPlayer(game, player).discard
    .filter(c => CardType(c.cardId) === "Unit" && (CardCost(c.cardId) ?? 0) <= 2 && !TraitContains(c.cardId, "Vehicle", player))
    .map(c => ({ id: c.playId, label: `Play ${CardTitle(c.cardId)}` }));
  return options.length === 0 ? null
    : { type: "choose-one", cardId: "ASH_104", player, data: { remaining }, options: [...options, { id: "done", label: "Done" }], continuation: null };
}

/** ASH_224 Elzar Mann — one Advantage token at a time; then the opponent searches twice that many cards for an event. */
export function elzarPick(game: GameState, log: string[], player: PlayerId, selfPlayId: string, given: number): PendingResolution | null {
  const others = GetUnitsForPlayer(player).filter(u => u.playId !== selfPlayId);
  if (given < 5 && others.length > 0) {
    return { type: "choose-one", cardId: "ASH_224", player, data: { given, self: selfPlayId }, continuation: null,
      options: [...others.map(u => ({ id: u.playId, label: `Advantage token to ${CardTitle(u.cardId)}` })), { id: "done", label: "Done" }] };
  }
  return elzarSearch(player, given);
}

export function elzarSearch(player: PlayerId, given: number): PendingResolution | null {
  return given === 0 ? null : searchDeck("ASH_224", GetOtherPlayer(player), given * 2, "draw", { filter: { type: "Event" }, maxChoices: 1 });
}

/** "Name a card": the answer comes back as the card's title. */
export function nameACard(cardId: string, player: PlayerId, sourcePlayId: string | undefined, helperText: string,
  continuation: PendingResolution | null = null): AbilityTargetPending {
  return { type: "ability-target", cardId, player, sourcePlayId, helperText, fromPlayIds: [], fromChoices: AllCardTitles(), continuation };
}
