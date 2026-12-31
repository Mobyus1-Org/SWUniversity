import { nameACard } from "@/server/engine/actions/when-played";
import { theClientExhaust, vizagoReveal, goraxChoice } from "@/server/engine/actions/priority-phase";
import { EnemyNonLeadersThatAttackedBase } from "@/server/engine/core-functions";
import { CardTraits } from "@/server/engine/card-db/generated";
import { buildDiscardThreeReturn, buildLookThreeDiscard } from "@/server/engine/actions/deck-look";
import { solarSailerXp } from "@/server/engine/actions/when-played";
import { PlayerId } from "@/lib/engine/core-models";
import { Unit } from "@/server/engine/unit";
import { ChooseOnePending, ReturnFromDiscardPending, ChooseIndirectTargetPending, OnAttackOrderPending, OnAttackTriggerEntry, PendingResolution, ResolveAttackPending, SpreadDamagePending, GiveXpMultiplePending, SpreadHealPending, MillPending, AbilityTargetPending, AbilityOptionPending, DiscardFromHandPending } from "@/server/engine/pending-resolution";
import { buildSeparatistCouncil } from "@/server/engine/actions/when-played";
import { CountBounties } from "@/server/engine/card-db/keyword-dictionaries.ts/bounty";
import { CreateTieFighter, DefeatCreditTokens, CreateCreditToken } from "@/server/engine/token-helpers";
import { WOLFFE_NO_BASE_HEAL, HealBaseForPlayer, UsableCreditTokens, ExhaustUnitByAbility, AhsokasLightsabersOffer, NuteGunrayOffer, DefeatableUpgradePlayIds, EnfysNest198Offer, CovetousRivalsOffer, XanaduBloodOffer, PreventBaseHealingThisPhase, BossNassOffer, BossLyonieOffer, IsResistanceOrResistanceUpgraded, MostPowerfulFriendlyVillainyUnits, GetUnitByPlayId, GetOtherPlayer, ReadyUnit, CardsDrawnThisPhase, buildIndirectDamage, AllGroundUnits, AllSpaceUnits, AllUnits, IsCoordinateActive, DealDamageToBase, GetBaseDamage, GetGame, GetHand, GetUnitsForPlayer, GetPlayer, GetLeaderForPlayer, InitiativePlayer, TraitContains, IsLeaderUnit, UnitAttackedThisPhase, UnitWasDefeatedThisPhase, CardWasPlayedThisPhase, HasOnAttack, UpgradeGrantsOnAttack, GetCurrentEffectsForPlayer, CanDisclose, chooseAndDefeatUnit, mandatoryTarget, mandatoryUnitTarget, optionalTarget, searchDeck, buildVaneeAbility, buildNihilusAbility, buildTakeControlOfUpgrade, buildMoveUpgradeSameController, DealDamageToUnit, DrawCardForPlayer, PlayerControlsCardWithTitle, PlayerHasUnitWithAspectInPlay, CanDiscloseAnyOf, SEC_004_ASPECTS, LAWBRINGER_ASPECTS, GivePowerMod, QueueWhenDiscardedTrigger, ResourceTopCardOfDeck, optionalPayResource, CreateForceToken, GiveStatModForPhase, UnitRemainingHp, NumberOfUnitsInArena, UpgradesYouControl, FriendlyUnitsAloneInArena, buildPhasmaOnMyCommandOffer, UnitArenaOf, UnitTraits, buildJarJarDamageAndHeal, AfterNonCombatUnitDamage, FriendlyUnitsWithTrait, DiscardFromTopOfDeck, buildThrawnExperience, buildLeiaDrawAndReturn, buildHanTokenDefeat, buildMaulChoice, OtherFriendlyUnitsThatEnteredPlayThisPhase, LeaderAbilitiesIgnored, negotiatorResourceShuffle } from "@/server/engine/core-functions";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import { AttackAbilityCardIds } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { CardCost, CardTitle, CardIsUnique, CardAspects, CardType, AllCardTitles, AllCardTraits } from "@/server/engine/card-db/generated";
import { applyDarksaberOnAttack } from "../on-attack-helper";
import { spendableFor } from "@/server/engine/card-playability";
import { IsPilotUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { CreateCloneTrooper, CreateBattleDroid, GiveAdvantageTokens, GiveExperienceTokens, CreateSpy, PlayerGaveTokenUpgradeThisPhase } from "@/server/engine/token-helpers";
import { CreateMandalorianToken, CreateXWing, CreateBeast, UnitsWithTokenUpgrade } from "@/server/engine/token-helpers";
import { law178Offer, law191Offer, law224Offer, jabbasRancorDamage, leiaCalculatedDistractionPick, buildTraskWalkerChoice, buildAethersprite, buildTwinsSentinel, buildPreVizslaOffer, buildC3poNumberChoice, buildHarbingerPick } from "@/server/engine/actions/when-played";

/**
 * On Attack abilities — called after the attack target is chosen.
 * Returns a PendingResolution if the ability requires player input, or null
 * if no ability triggers for this attacker.
 * The `continuation` is the ResolveAttackPending that executes combat once
 * the on-attack ability finishes resolving.
 *
 * Pass `skipOrderingPrompt: true` when calling for the last remaining trigger
 * after the player already resolved earlier triggers from an on-attack-order choice.
 */
/**
 * Splice `insert` in front of combat inside an already-built pending chain.
 *
 * Every builder threads the SAME ResolveAttackPending object through each level it creates
 * (`optionalTarget` puts it on both the option and its `onYes`), so the reliable way to find
 * "the point where this chain hands off to combat" is object identity, not shape. Any
 * continuation that is exactly `combat` becomes `insert` — and since `insert` already continues
 * into `combat`, the chain still ends in the attack.
 */
function chainBeforeCombat(
  pending: PendingResolution,
  combat: ResolveAttackPending,
  insert: PendingResolution,
): PendingResolution {
  // `optionalTarget` hangs the follow-up target off `onYes`, which the continuation walk alone
  // misses — so both links are walked, at every level (a chain of several deferred upgrade
  // abilities nests one option inside another's continuation).
  const swap = (node: PendingResolution): PendingResolution => {
    let out = node;
    if ("continuation" in node && node.continuation) {
      out = (node.continuation === combat
        ? { ...node, continuation: insert }
        : { ...node, continuation: swap(node.continuation) }) as PendingResolution;
    }
    const onYes = (out as { onYes?: PendingResolution | null }).onYes;
    if (onYes) {
      out = { ...out, onYes: onYes === combat ? insert : swap(onYes) } as PendingResolution;
    }
    const decline = (out as { declineContinuation?: PendingResolution | null }).declineContinuation;
    if (decline) {
      out = { ...out, declineContinuation: decline === combat ? insert : swap(decline) } as PendingResolution;
    }
    return out;
  };
  return swap(pending);
}

/**
 * LAW_014 Enfys Nest — splice `insert` (her offer) where an On Attack ability's chain hands off to
 * `combat`, on the routes where the ability was actually USED. A declined "may" is not a use
 * (CR 32.3): an option with a Yes step keeps its own `continuation` (the No route) untouched, and an
 * option whose Yes and No share `continuation` gets `declineContinuation` set to the original route.
 */
function spliceAfterUse(
  pending: PendingResolution,
  combat: ResolveAttackPending,
  insert: PendingResolution,
): PendingResolution {
  const swap = (node: PendingResolution): PendingResolution => {
    let out = node;
    const isOption = node.type === "ability-option";
    const onYes = (node as { onYes?: PendingResolution | null }).onYes;
    if ("continuation" in node && node.continuation) {
      const cont = node.continuation;
      if (isOption && !onYes) {
        out = { ...node, continuation: cont === combat ? insert : swap(cont), declineContinuation: cont } as PendingResolution;
      } else if (!isOption) {
        out = { ...node, continuation: cont === combat ? insert : swap(cont) } as PendingResolution;
      }
    }
    if (onYes) out = { ...out, onYes: onYes === combat ? insert : swap(onYes) } as PendingResolution;
    return out;
  };
  return swap(pending);
}

/**
 * LAW_014 Enfys Nest — "When you use an 'On Attack' ability: You may pay 2 resources and exhaust this
 * leader. If you do, use that ability again." Deployed: free, once each round. The offer for one
 * ability, or null when she can't use it now.
 */
function enfysNestOffer(
  attacker: Unit,
  source: NonNullable<AbilityOptionPending["reuseOnAttack"]>,
  combat: ResolveAttackPending,
): AbilityOptionPending | null {
  const game = GetGame();
  if (!game) return null;
  const gs = game.currentGameState;
  const player = attacker.controller;
  const leader = GetLeaderForPlayer(player);
  if (leader.cardId !== "LAW_014" || LeaderAbilitiesIgnored()) return null;
  if (leader.deployed) {
    const enfys = GetUnitByPlayId(gs, leader.deployedPlayId ?? "");
    if (!enfys || Unit.FromInterface(enfys).LostAbilities()) return null;
    if (gs.currentEffects.some(e => e.cardId === ENFYS_USED_THIS_ROUND && e.affectedPlayer === player)) return null;
  } else if (!leader.ready || spendableFor(gs, player) < 2) {
    return null;
  }
  const what = `${CardTitle(source.cardId)}'s "On Attack" ability`;
  return {
    type: "ability-option",
    cardId: "LAW_014",
    player,
    sourcePlayId: attacker.playId,
    helperText: leader.deployed ? `Use ${what} again?` : `Pay 2 and exhaust ${CardTitle("LAW_014")} to use ${what} again?`,
    yesLabel: "Use again",
    noLabel: "Pass",
    onYes: null,
    reuseOnAttack: source,
    continuation: combat,
  };
}

/** LAW_014 Enfys Nest (deployed) — her once-each-round ability has been used. */
export const ENFYS_USED_THIS_ROUND = "LAW_014_usedThisRound";

/** The attack this chain eventually hands off to. */
function findCombat(node: PendingResolution | null | undefined): ResolveAttackPending | null {
  if (!node) return null;
  if (node.type === "resolve-attack") return node;
  return findCombat((node as { continuation?: PendingResolution | null }).continuation)
    ?? findCombat((node as { onYes?: PendingResolution | null }).onYes);
}

/** Drops every Enfys Nest offer still waiting in `node`'s chain — once used, the rest are moot. */
function withoutEnfysOffers(node: PendingResolution | null): PendingResolution | null {
  if (!node) return null;
  if (node.type === "ability-option" && node.cardId === "LAW_014") return withoutEnfysOffers(node.continuation);
  let out = node;
  for (const key of ["continuation", "onYes", "declineContinuation"] as const) {
    const next = (out as unknown as Record<string, unknown>)[key] as PendingResolution | null | undefined;
    if (next && next.type !== "resolve-attack") out = { ...out, [key]: withoutEnfysOffers(next) } as PendingResolution;
  }
  return out;
}

/**
 * LAW_014 Enfys Nest — Yes: "use that ability again". The cost (front: 2 resources and the exhaust;
 * deployed: the once-each-round marker) is paid by the caller. Re-runs the same ability on the same
 * attacker, then the rest of the attack, with any further Enfys offers dropped.
 */
export function ReuseOnAttack(pending: AbilityOptionPending): PendingResolution | null {
  const rest = withoutEnfysOffers(pending.continuation ?? null);
  const source = pending.reuseOnAttack;
  const game = GetGame();
  const combat = findCombat(rest);
  const unit = game && pending.sourcePlayId ? GetUnitByPlayId(game.currentGameState, pending.sourcePlayId) : undefined;
  if (!source || !combat || !unit) return rest;
  const attacker = Unit.FromInterface(unit);
  game!.gameLog.push(`${CardTitle("LAW_014")}: ${CardTitle(source.cardId)}'s On Attack ability is used again.`);
  let rerun: PendingResolution | null = null;
  if (source.kind === "innate") {
    rerun = resolveInnateOnAttack(source.cardId, attacker, combat);
  } else if (source.kind === "upgrade") {
    const upgrade = attacker.upgrades.find(u => u.playId === source.upgradePlayId);
    rerun = upgrade ? resolveUpgradeOnAttack(upgrade, attacker, combat) : null;
  } else {
    applyEffectOnAttack(source.cardId, attacker, combat);
  }
  if (!rerun || rerun === combat) return rest;
  return rest === combat ? rerun : chainBeforeCombat(rerun, combat, rest!);
}

/**
 * Adds `next` to the upgrade On Attack abilities waiting for player input, after any already
 * queued: each one's hand-off to combat becomes the next one, so all of them resolve before combat.
 */
function queueDeferred(
  existing: PendingResolution | null,
  combat: ResolveAttackPending,
  next: PendingResolution | null,
): PendingResolution | null {
  if (!next || next === combat) return existing; // nothing to ask (a builder that fizzled hands back combat)
  return existing ? chainBeforeCombat(existing, combat, next) : next;
}

/**
 * The On Attack ability `upgrade` grants its host. An auto ability applies here and returns null;
 * one that needs input returns its pending, ending in `continuation` (combat). Also what LAW_014
 * Enfys Nest re-runs to "use that ability again".
 */
function resolveUpgradeOnAttack(
  upgrade: { cardId: string; controller: PlayerId; playId: string },
  attacker: Unit,
  continuation: ResolveAttackPending,
): PendingResolution | null {
  switch (upgrade.cardId) {
    case "LAW_125": { // Watchful — look at the top card of a deck.
      const gs125 = GetGame()?.currentGameState;
      if (!gs125) return continuation;
      const options = ([1, 2] as const).filter(p => (p === 1 ? gs125.player1 : gs125.player2).deck.length > 0)
        .map(p => ({ id: String(p), label: p === attacker.controller ? "Your deck" : "Opponent's deck" }));
      return options.length === 0 ? continuation : { type: "choose-one", cardId: "LAW_125", player: attacker.controller, options, continuation };
    }
    case "SEC_038": { // Condemn — "On Attack: The defending player may disclose [Vigilance,
                      // Villainy]. If they do, this unit gets –6/–0 for this attack." Each Condemn
                      // grants its own. Not offered when that player can't disclose both.
      const target038 = continuation.target;
      const defender038: PlayerId = target038.type === "base"
        ? target038.player
        : (AllUnits().find(u => u.playId === target038.playId)?.controller ?? GetOtherPlayer(attacker.controller));
      if (!CanDisclose(defender038, ["Vigilance", "Villainy"])) break;
      return ({
        type: "ability-option",
        cardId: "SEC_038",
        player: defender038,
        revealsFromHand: defender038,
        sourcePlayId: attacker.playId,
        helperText: `Disclose Vigilance and Villainy to give ${CardTitle(attacker.cardId)} –6/–0 for this attack?`,
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: null,
        continuation,
      } satisfies AbilityOptionPending);
      break;
    }
    case "JTL_018": // Kazuda Xiono piloting — same On Attack as his deployed side.
      return (kazudaSilencePending(attacker, continuation));
    case "JTL_142": { // Darth Vader piloting — "On Attack: You may deal 1 damage to a unit. If a
                      // unit is defeated this way, you may deal 1 damage to a unit or base."
                      // The follow-up is chained in the JTL_142_pilot dispatch case, which is
                      // what knows whether the first damage actually defeated anything.
      const allUnits142 = AllUnits();
      if (allUnits142.length > 0) {
        return (optionalTarget("JTL_142_pilot",
          attacker.controller, allUnits142.map(u => u.playId),
          "Deal 1 damage to a unit?", { yesLabel: "Deal 1", sourcePlayId: attacker.playId, continuation }));
      }
      break;
    }
    case "JTL_008": { // Wedge Antilles piloting — same On Attack as his deployed side: the next
                      // Pilot card you play this phase costs 1 resource less. Auto, no prompt.
      const game008u = GetGame();
      if (game008u) {
        game008u.currentGameState.currentEffects.push({
          cardId: "JTL_008_next_pilot",
          duration: "Phase",
          affectedPlayer: attacker.controller,
        });
        game008u.gameLog.push(`${CardTitle("JTL_008")}: the next Pilot card you play this phase costs 1 resource less.`);
      }
      break;
    }
    case "JTL_046": { // Paige Tico piloting — "On Attack: Give an Experience token to this unit,
                      // then deal 1 damage to it." Mandatory and self-targeting, so it resolves
                      // inline. Order matters: the Experience (+1/+1) lands BEFORE the damage,
                      // so a host on its last point of HP survives its own trigger.
      const game046 = GetGame();
      if (game046) {
        GiveExperienceTokens(game046.currentGameState, attacker, 1, game046.gameLog, attacker.controller, "JTL_046");
        DealDamageToUnit(game046.currentGameState, "JTL_046", attacker.playId, 1, game046.gameLog);
      }
      break;
    }
    case "LOF_138": { // Sith Holocron — "On Attack: You may deal 2 damage to a friendly unit. If
                      // you do, this unit gets +2/+0 for this attack." The host is itself a
                      // friendly unit, so it can pay the 2 to power up its own swing.
      const friendly138 = GetUnitsForPlayer(attacker.controller);
      if (friendly138.length > 0) {
        return (optionalTarget("LOF_138", attacker.controller,
          friendly138.map(u => u.playId),
          "Deal 2 damage to a friendly unit for +2/+0 this attack?",
          { yesLabel: "Deal 2", sourcePlayId: attacker.playId, continuation }));
      }
      break;
    }
    case "IC27_111": // reprint of LOF_139
    case "LOF_139": { // Battle Fury — "On Attack: Discard a card from your hand." Mandatory, and
                      // a drawback rather than a benefit; an empty hand simply fizzles.
      if (GetHand(attacker.controller).length > 0) {
        return ({
          type: "discard-from-hand",
          targetPlayer: attacker.controller,
          count: 1,
          continuation,
        } satisfies DiscardFromHandPending);
      }
      break;
    }
    case "SHD_104": // Inspiring Mentor — "On Attack: Give an Experience token to another friendly
    case "IC27_085": { // unit." Mandatory; "another" excludes the attacker wearing it.
      const others104 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId);
      if (others104.length > 0) {
        return (mandatoryTarget("SHD_104",
          attacker.controller, others104.map(u => u.playId), continuation));
      }
      break;
    }
    case "SHD_175": { // Armed to the Teeth — "On Attack: Give another friendly unit +2/+0 for
                      // this phase." Mandatory, and "another" excludes the attacker wearing it.
      const others175 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId);
      if (others175.length > 0) {
        return (mandatoryTarget("SHD_175",
          attacker.controller, others175.map(u => u.playId), continuation));
      }
      break;
    }
    case "JTL_012": { // Luke Skywalker piloting a Fighter — "On Attack: You may deal 3 damage to a unit."
      const allUnits012 = AllUnits();
      if (allUnits012.length > 0) {
        return (optionalTarget("JTL_012_pilot",
          attacker.controller, allUnits012.map(u => u.playId), "Deal 3 damage to a unit?", { continuation }));
      }
      break;
    }
    case "TWI_121": { // General's Blade — a Jedi host gains "On Attack: The next unit you play this phase
                      // costs 2 resources less." A valued next-unit discount.
      GetGame()!.currentGameState.currentEffects.push({ cardId: "SHD_006_next_unit", duration: "Phase", affectedPlayer: attacker.controller, value: 2 });
      GetGame()!.gameLog.push(`${CardTitle("TWI_121")}: the next unit you play this phase costs 2 less.`);
      break;
    }
    case "JTL_048": { // Cassian Andor (piloting) — "On Attack: Discard a card from the defending player's deck.
                      // If that card costs 3 or less, draw a card."
      const defending048: PlayerId = continuation.target.type === "base" ? continuation.target.player : GetOtherPlayer(attacker.controller);
      const [milled048] = DiscardFromTopOfDeck(GetGame()!.currentGameState, defending048, 1, GetGame()!.gameLog, "JTL_048");
      if (milled048 && (CardCost(milled048) ?? 0) <= 3) DrawCardForPlayer(GetGame()!.currentGameState, GetGame()!.gameLog, attacker.controller);
      break;
    }
    case "JTL_066": { // Trace Martez (piloting) — "On Attack: You may heal 2 total damage from any number of units."
      const damaged066 = AllUnits().filter(u => u.damage > 0);
      if (damaged066.length === 0) break;
      return { type: "spread-heal", cardId: "JTL_066", player: attacker.controller, maxHeal: 2, eligiblePlayIds: damaged066.map(u => u.playId), continuation } satisfies SpreadHealPending;
    }
    case "JTL_139": { // Dengar (piloting) — "On Attack: Deal 2 indirect damage to a player. If this unit is an
                      // Underworld unit, deal 3 indirect damage instead." Aimed at the opponent.
      const amount139 = TraitContains(attacker.cardId, "Underworld", attacker.controller, attacker.playId) ? 3 : 2;
      return buildIndirectDamage("JTL_139", attacker.controller, GetOtherPlayer(attacker.controller), amount139, continuation, attacker.playId) ?? continuation;
    }
    case "JTL_187": // Bossk (piloting) — resolved in applyAutoOnAttackEffects with his printed On Attack.
      break;
    case "LAW_186": { // Enfys Nest's Helmet — "On Attack: You may give another unit +3/+0 for this phase."
      const others186 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others186.length === 0) break;
      return optionalTarget("LAW_186", attacker.controller, others186.map(u => u.playId), "Give another unit +3/+0 for this phase?", { yesLabel: "+3/+0", continuation });
    }
    case "JTL_227": { // Superheavy Ion Cannon — "On Attack: You may exhaust a non-leader unit the defending
                      // player controls. If you do, deal indirect damage equal to its power to that player."
                      // Only a READY unit can be exhausted — an exhausted one would make "if you do" false.
      const ready227 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(u => u.ready && !IsLeaderUnit(u));
      if (ready227.length === 0) break;
      return optionalTarget("JTL_227", attacker.controller, ready227.map(u => u.playId),
        "Exhaust a non-leader unit to deal indirect damage equal to its power?",
        { yesLabel: "Exhaust", sourcePlayId: attacker.playId, continuation });
    }
    case "TS26_52": { // Sith Traditions — "On Attack: Give an Experience token to this unit."
      const g52 = GetGame()!;
      GiveExperienceTokens(g52.currentGameState, attacker, 1, g52.gameLog, attacker.controller, "TS26_52");
      break;
    }
    case "TS26_35": // Ahsoka's Lightsabers — may Shield an enemy unit; if so, the next event costs 2 less.
      return AhsokasLightsabersOffer(attacker.controller, continuation) ?? continuation;
    case "LOF_187": { // Corrupted Saber — Force host only: "On Attack: The defender gets –2/–0 for this attack."
      if (continuation.target.type !== "unit") break;
      const def187 = GetUnitByPlayId(GetGame()!.currentGameState, continuation.target.playId);
      if (def187) GivePowerMod("LOF_187", def187, -2, "ForAttack", GetGame()!.gameLog);
      break;
    }
    case "JTL_035": { // Tam Ryvora (piloting) — "On Attack: Give an enemy unit in this arena –1/–1 for this phase."
      const arena035 = UnitArenaOf(GetGame()!.currentGameState, attacker.playId);
      const enemies035 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(u => UnitArenaOf(GetGame()!.currentGameState, u.playId) === arena035);
      if (enemies035.length === 0) break;
      return mandatoryTarget("JTL_035", attacker.controller, enemies035.map(u => u.playId), continuation);
    }
    case "LOF_051": { // Jedi Holocron — "On Attack: You may heal 3 damage from another unit."
      const hurt = AllUnits().filter(u => u.playId !== attacker.playId && u.damage > 0);
      if (hurt.length === 0) break;
      return optionalTarget("LOF_051", attacker.controller, hurt.map(u => u.playId),
        "Heal 3 damage from another unit?", { yesLabel: "Heal 3", continuation });
    }
    case "LAW_225": { // Han's Golden Dice
      const gs = GetGame()!.currentGameState;
      const [top] = DiscardFromTopOfDeck(gs, attacker.controller, 1, GetGame()!.gameLog, "LAW_225");
      if (top && (CardCost(top) ?? 0) % 2 === 1) CreateCreditToken(gs, attacker.controller, GetGame()!.gameLog, "LAW_225");
      break;
    }
    case "SHD_074": { // Vambrace Grappleshot — attached unit gains "On Attack: Exhaust the defender."
      if (continuation.target.type !== "unit") break;
      const defender074 = GetUnitByPlayId(GetGame()!.currentGameState, continuation.target.playId);
      if (defender074) {
        ExhaustUnitByAbility(defender074, attacker.controller);
        GetGame()!.gameLog.push(`${CardTitle("SHD_074")}: exhausted ${CardTitle(defender074.cardId)}.`);
      }
      break;
    }
    case "SOR_121": { // Hardpoint Heavy Blaster
      if (continuation.target.type === "unit") {
        const defenderPlayId = continuation.target.playId;
        const inGround = AllGroundUnits().some(u => u.playId === defenderPlayId);
        const arenaUnits = inGround ? AllGroundUnits() : AllSpaceUnits();
        if (arenaUnits.length > 0) {
          return (optionalTarget("SOR_121",
            attacker.controller, arenaUnits.map(u => u.playId),
            "Deal 2 damage to a unit in the defender's arena?", { continuation }));
        }
      }
      break;
    }
    case "JTL_172": // Twin Laser Turret — "On Attack: Deal 1 damage to each of up to 2 units in this arena."
      return (buildTwinLaserTurretPending(attacker, continuation));
    case "SOR_214": { // Smuggling Compartment — On Attack: Ready a resource.
      const game214 = GetGame();
      if (game214) {
        const pState214 = attacker.controller === 1 ? game214.currentGameState.player1 : game214.currentGameState.player2;
        const exhausted214 = pState214.resources.find(r => !r.ready);
        if (exhausted214) {
          exhausted214.ready = true;
          game214.gameLog.push(`${CardTitle("SOR_214")}: readied a resource.`);
        }
      }
      break;
    }
    case "SOR_054": { // Jedi Lightsaber — if attached unit is Force, give defender -2/-2 for this phase
      if (TraitContains(attacker.cardId, "Force", attacker.controller, attacker.playId)
        && continuation.target.type === "unit") {
        const defPlayId054 = continuation.target.playId;
        const defender054 = AllUnits().find(u => u.playId === defPlayId054);
        const game054 = GetGame();
        if (defender054 && game054) {
          game054.currentGameState.currentEffects.push({
            cardId: "SOR_054",
            duration: "Phase",
            affectedPlayer: defender054.controller,
            targetPlayId: defPlayId054,
          });
          game054.gameLog.push(`${CardTitle("SOR_054")}: defender gets –2/–2 for this phase.`);
        }
      }
      break;
    }
    case "SOR_137": { // Fallen Lightsaber — if attached unit is Force, deal 1 damage to each defending player's ground unit
      if (TraitContains(attacker.cardId, "Force", attacker.controller, attacker.playId)) {
        const game137 = GetGame();
        if (game137) {
          const gs137 = game137.currentGameState;
          const defPlayer137 = attacker.controller === 1 ? 2 : 1;
          const defGround137 = [...(defPlayer137 === 1 ? gs137.player1.groundArena : gs137.player2.groundArena)];
          for (const groundUnit of defGround137) {
            DealDamageToUnit(gs137, "SOR_137", groundUnit.playId, 1, game137.gameLog);
          }
          if (defGround137.length > 0) {
            game137.gameLog.push(`${CardTitle("SOR_137")}: dealt 1 damage to each of the defending player's ground units.`);
          }
        }
      }
      break;
    }
    case "SEC_210": { // Stolen Starpath Unit — "On Attack: Name a card. The defending player
                      // reveals their hand. For each card in their hand with that name, create
                      // a Spy token." No hand to reveal means nothing to name.
      {
        const defender210 = continuation.target.type === "base"
          ? continuation.target.player
          : AllUnits().find(u => u.playId === (continuation.target as { playId: string }).playId)?.controller;
        const game210 = GetGame();
        if (defender210 && game210 && GetPlayer(game210.currentGameState, defender210).hand.length > 0) {
          return ({
            type: "ability-target",
            cardId: "SEC_210",
            player: attacker.controller,
            sourcePlayId: attacker.playId,
            helperText: "The defending player reveals their hand; create a Spy token for each card with that name.",
            fromPlayIds: [],   // any card title is valid; the UI renders fromChoices
            fromChoices: AllCardTitles(),
            continuation,
          });
        }
      }
      break;
    }
    case "SEC_264": { // Clandestine Connections — On Attack: You may pay 2 resources. If you do, deal 2 damage to a base.
      {
        const game264 = GetGame();
        if (game264) {
          const pState264 = attacker.controller === 1 ? game264.currentGameState.player1 : game264.currentGameState.player2;
          const ready264 = pState264.resources.filter(r => r.ready).length;
          const credits264 = pState264.supplemental.creditTokens ?? 0;
          if (ready264 + credits264 >= 2) { // can afford
            return ({
              type: "ability-option",
              cardId: "SEC_264",
              player: attacker.controller,
              sourcePlayId: attacker.playId,
              helperText: "Pay 2 to deal 2 damage to a base?",
              yesLabel: "Pay 2",
              noLabel: "Skip",
              onYes: null,
              continuation,
            });
          }
        }
      }
      break;
    }
    case "SHD_126": { // The Darksaber
      applyDarksaberOnAttack(attacker);
      break;
    }
    case "SHD_177": { // Vambrace Flamethrower
      {
        const game = GetGame();
        if (game) {
          const gs = game.currentGameState;
          const opponent = attacker.controller === 1 ? 2 : 1;
          const enemyGround = (opponent === 1 ? gs.player1.groundArena : gs.player2.groundArena)
            .map(u => u.playId);
          if (enemyGround.length > 0) {
            const spreadPending: SpreadDamagePending = {
              type: "spread-damage",
              cardId: "SHD_177",
              player: attacker.controller,
              totalDamage: 3,
              optional: true,
              eligiblePlayIds: enemyGround,
              continuation,
            };
            return ({
              type: "ability-option",
              player: attacker.controller,
              cardId: "SHD_177",
              helperText: "Deal 3 damage divided among enemy ground units?",
              onYes: spreadPending,
              continuation,
            });
          }
        }
      }
      break;
    }
  }
  return null;
}

/**
 * On Attack abilities an EFFECT grants the attacker (JTL_156 Trench Run). All auto: applied here.
 * Also what LAW_014 Enfys Nest re-runs to "use that ability again".
 */
function applyEffectOnAttack(effectCardId: string, attacker: Unit, continuation: ResolveAttackPending): void {
  switch (effectCardId) {
  case "JTL_156": { // Trench Run grants the attacker: "On Attack: Discard 2 cards from the
                    // defending player's deck. Deal unpreventable damage equal to the
                    // difference in the discarded cards' costs to this unit."
    const game156 = GetGame();
    if (!game156) break;
    const gs156 = game156.currentGameState;
    // The defending player is whoever owns the attack's target.
    const opponent156: PlayerId = attacker.controller === 1 ? 2 : 1;
    const target156 = continuation.target;
    const defender156: PlayerId = target156.type === "base"
      ? target156.player
      : (AllUnits().find(u => u.playId === target156.playId)?.controller ?? opponent156);
    const defState156 = defender156 === 1 ? gs156.player1 : gs156.player2;

    const discarded156: string[] = [];
    for (let i = 0; i < 2; i++) {
      const top = defState156.deck.pop(); // the top of the deck is the END of the array
      if (!top) break;
      discarded156.push(top.cardId);
      const discardPlayId156 = String(gs156.nextPlayId++);
      defState156.discard.unshift({
        cardId: top.cardId,
        playId: discardPlayId156,
        owner: defender156,
        controller: defender156,
        turnDiscarded: gs156.currentRound,
        discardEffect: "",
      });
      QueueWhenDiscardedTrigger(gs156, defender156, top.cardId, discardPlayId156, "Deck");
    }
    if (discarded156.length > 0) {
      game156.gameLog.push(`${CardTitle("JTL_156")}: discarded ${discarded156.map(c => CardTitle(c)).join(", ")} from player ${defender156}'s deck.`);
    }
    // "the difference in the discarded cards' costs" — needs both cards to have a difference.
    if (discarded156.length === 2) {
      const diff156 = Math.abs(CardCost(discarded156[0]) - CardCost(discarded156[1]));
      if (diff156 > 0) {
        // Unpreventable: applied straight to the unit, ignoring Shields and any prevention.
        const self156 = GetUnitsForPlayer(attacker.controller).find(u => u.playId === attacker.playId);
        if (self156) {
          self156.damage += diff156;
          AfterNonCombatUnitDamage(gs156, self156, diff156, attacker.controller);
          game156.gameLog.push(`${CardTitle("JTL_156")}: dealt ${diff156} unpreventable damage to ${CardTitle(attacker.cardId)}.`);
        }
      }
    }
      break;
    }
    default: break;
  }
}

export function resolveOnAttackTrigger(
  attacker: Unit,
  continuation: ResolveAttackPending,
  opts: { skipOrderingPrompt?: boolean } = {},
): PendingResolution | null {
  // SEC_038 Condemn — while attacking, the unit "loses all OTHER abilities": every On Attack it has
  // or was granted is gone except Condemn's own.
  const condemned = attacker.HasCondemnBlank();
  const activeUpgrades = attacker.upgrades.filter(u =>
    UpgradeGrantsOnAttack(u.cardId, u.controller, u.playId) && (!condemned || u.cardId === "SEC_038"));
  const unitHasOnAttack = HasOnAttack(attacker.cardId, attacker.controller, attacker.playId);
  const hasOtherTrigger = activeUpgrades.length > 0 || unitHasOnAttack;

  // When attacking a unit with two or more simultaneous On-Attack triggers, give the active
  // player an ordering choice before resolving any of them.
  if (!opts.skipOrderingPrompt && hasOtherTrigger && continuation.target.type === "unit") {
    const targetPlayId = continuation.target.playId;
    const hasSab = (() => {
      try { return HasSaboteur(attacker.cardId, attacker.playId, attacker.controller); }
      catch { return false; }
    })();
    if (hasSab) {
      // Saboteur is a keyword, not a free-standing trigger. Its only *orderable* part is the
      // triggered ability "defeat the defender's Shield tokens" — which does nothing, and so
      // shouldn't appear in the ordering, unless the defender actually has Shields. (The
      // Sentinel-ignoring half is a constant ability, handled at target selection.)
      const defenderUnit = AllUnits().find(u => u.playId === targetPlayId);
      const saboteurHasEffect = !!defenderUnit?.upgrades.some(u => u.cardId === "SOR_T02");

      const triggers: OnAttackTriggerEntry[] = [];
      if (saboteurHasEffect) triggers.push({ cardId: "saboteur", label: `${CardTitle(attacker.cardId)} — Saboteur` });
      triggers.push(...activeUpgrades.map(u => ({ cardId: u.cardId, label: `${CardTitle(u.cardId)} — On Attack` })));
      if (HasOnAttack(attacker.cardId)) triggers.push({ cardId: attacker.cardId, label: `${CardTitle(attacker.cardId)} — On Attack` });

      // Only prompt when there is a genuine ordering choice (2+ triggers). With Saboteur
      // excluded as a no-op, a lone remaining trigger just resolves normally below.
      if (triggers.length >= 2) {
        return {
          type: "on-attack-order",
          attackerPlayId: attacker.playId,
          player: attacker.controller,
          triggers,
          continuation,
        } satisfies OnAttackOrderPending;
      }
    }
  }

  // Effect-granted On Attack abilities (none while Condemned — it can't gain abilities)
  const effectOffers: NonNullable<AbilityOptionPending["reuseOnAttack"]>[] = [];
  for(const currentEffect of condemned ? [] : GetCurrentEffectsForPlayer(attacker.controller)) {
    if (currentEffect.targetPlayId && currentEffect.targetPlayId !== attacker.playId) continue;
    switch (currentEffect.cardId) {
      case "JTL_156": // Trench Run grants the attacker an On Attack ability
        applyEffectOnAttack(currentEffect.cardId, attacker, continuation);
        effectOffers.push({ kind: "effect", cardId: currentEffect.cardId });
        break;
    }
  }

  //Upgrade-granted On Attack abilities.
  // An interactive upgrade (one that needs player input) is queued in `deferredPending` rather
  // than returned immediately, so that any auto (fire-and-forget) upgrade abilities later in the
  // list — e.g. The Darksaber's Experience-token grant — still resolve instead of being dropped.
  // Several interactive upgrades queue one after another (queueDeferred), none is dropped.
  // LAW_014 Enfys Nest — after each On Attack ability that is used, an offer to use it again.
  let deferredPending: PendingResolution | null = null;
  for (const source of effectOffers) {
    deferredPending = queueDeferred(deferredPending, continuation, enfysNestOffer(attacker, source, continuation));
  }
  for (const upgrade of activeUpgrades) {
    const upgradePending = resolveUpgradeOnAttack(upgrade, attacker, continuation);
    const offer = enfysNestOffer(attacker, { kind: "upgrade", cardId: upgrade.cardId, upgradePlayId: upgrade.playId }, continuation);
    if (upgradePending && upgradePending !== continuation) {
      deferredPending = queueDeferred(deferredPending, continuation,
        offer ? spliceAfterUse(upgradePending, continuation, offer) : upgradePending);
    } else {
      deferredPending = queueDeferred(deferredPending, continuation, offer);
    }
  }
  // Innate On Attack abilities — the attacker's own, plus any it gained from a Support unit for
  // this attack. The granted ability resolves with `attacker` as its subject, so "this unit" in
  // the borrowed text correctly means the unit that is attacking.
  //
  // These run even when an upgrade already produced `deferredPending`. Returning that pending
  // here (as this used to) skipped the loop entirely, so an interactive upgrade silently swallowed
  // its host's own On Attack — reported as TWI_203 losing his Clone Trooper while wearing SEC_210.
  let resolved = activeUpgrades.length > 0;
  for (const sourceCardId of AttackAbilityCardIds(attacker)) {
    const pending = resolveInnateOnAttack(sourceCardId, attacker, continuation);
    if (pending === null) continue;              // this source has no On Attack ability
    const offer = enfysNestOffer(attacker, { kind: "innate", cardId: sourceCardId }, continuation);
    if (pending === continuation) { // resolved on its own (or fizzled: no legal target)
      resolved = true;
      deferredPending = queueDeferred(deferredPending, continuation, offer);
      continue;
    }
    const used = offer ? spliceAfterUse(pending, continuation, offer) : pending;
    // Needs player input. With an upgrade ability also waiting, the upgrade resolves after this
    // one and before combat, so it is spliced in wherever this pending pointed at combat.
    return deferredPending ? chainBeforeCombat(used, continuation, deferredPending) : used;
  }
  // A captured interactive upgrade ability resolves now (its continuation runs combat); all auto
  // upgrade abilities above have already applied.
  if (deferredPending) return deferredPending;
  // An upgrade-only or fizzled trigger still means combat proceeds; nothing at all means no trigger.
  return resolved ? continuation : null;
}

/**
 * JTL_172 Twin Laser Turret's granted "On Attack: Deal 1 damage to each of up to 2 units in this
 * arena." Any units in the arena the attacker is in — its own side and itself included — and zero
 * picks is allowed.
 */
export function buildTwinLaserTurretPending(
  attacker: Unit,
  continuation: ResolveAttackPending,
): AbilityTargetPending | null {
  const game = GetGame();
  if (!game) return null;
  const arena = UnitArenaOf(game.currentGameState, attacker.playId);
  const units = arena === "Ground" ? AllGroundUnits() : arena === "Space" ? AllSpaceUnits() : [];
  if (units.length === 0) return null;
  return {
    type: "ability-target",
    cardId: "JTL_172",
    player: attacker.controller,
    sourcePlayId: attacker.playId,
    helperText: "Deal 1 damage to each of up to 2 units in this arena.",
    fromPlayIds: units.map(u => u.playId),
    needsMultiple: true,
    maxTargets: 2,
    continuation,
  };
}

/**
 * Resolves the On Attack ability printed on `sourceCardId`, applied to `attacker`.
 * `sourceCardId` is normally the attacker's own cardId, but is the supporter's when the attacker
 * gained its abilities via Support.
 */
function resolveInnateOnAttack(
  sourceCardId: string,
  attacker: Unit,
  continuation: ResolveAttackPending,
): PendingResolution | null {
  switch (sourceCardId) {
    case "LOF_204": // Zuckuss
      return nameACard("LOF_204", attacker.controller, attacker.playId, "+4/+0 if the discarded card has that name.", continuation);
    case "HMW_188": // Giant Gorax — shared with its When Defeated.
      return goraxChoice(attacker.controller, continuation);
    case "IC27_049": { // Dexter Jettster
      return optionalPayResource("IC27_049", attacker.controller, "Pay 1 resource to look at the top 3 cards?", { continuation }) ?? continuation;
    }
    case "LAW_016": // The Client (deployed)
      return theClientExhaust(attacker.controller, continuation) ?? continuation;
    case "LAW_216": { // Jabba's Rancor — the opponent chooses a ground unit they control.
      const foe = attacker.controller === 1 ? 2 : 1;
      const gs216 = GetGame()?.currentGameState;
      const theirs = gs216 ? (foe === 1 ? gs216.player1 : gs216.player2).groundArena.map(u => u.playId) : [];
      return theirs.length === 0 ? continuation
        : { ...mandatoryTarget("LAW_216", foe, theirs, continuation), helperText: "Choose one of your ground units.", sourcePlayId: attacker.playId };
    }
    case "SEC_133": { // Syril Karn
      const needs = ["Aggression", "Aggression", "Villainy"];
      return !CanDisclose(attacker.controller, needs) ? continuation
        : { type: "ability-option", cardId: "SEC_133", player: attacker.controller, helperText: "Disclose AggressionAggressionVillainy?", yesLabel: "Disclose", noLabel: "Skip",
          onYes: { type: "play-from-hand", cardId: "SEC_133", player: attacker.controller, discloseNeeds: needs, continuation }, continuation };
    }
    case "SEC_218": { // Cikatro Vizago
      const gs218 = GetGame()?.currentGameState;
      return gs218 ? vizagoReveal(gs218, GetGame()!.gameLog, attacker.controller, continuation) : continuation;
    }
    case "SEC_220": { // Hired Slicer — which deck to reveal from.
      const gs220 = GetGame()?.currentGameState;
      if (!gs220) return continuation;
      const options = ([1, 2] as const).filter(p => (p === 1 ? gs220.player1 : gs220.player2).deck.length > 0)
        .map(p => ({ id: String(p), label: p === attacker.controller ? "Your deck" : "Opponent's deck" }));
      return options.length === 0 ? continuation : { type: "choose-one", cardId: "SEC_220", player: attacker.controller, options, continuation };
    }
    case "LAW_152": { // C-3PO — "another non-leader unit that shares a Trait with a friendly leader."
      const game152 = GetGame();
      if (!game152) return continuation;
      const pState = attacker.controller === 1 ? game152.currentGameState.player1 : game152.currentGameState.player2;
      const leaderTraits = new Set([...CardTraits(pState.leader.cardId),
        ...GetUnitsForPlayer(attacker.controller).filter(u => IsLeaderUnit(u)).flatMap(u => UnitTraits(u))]);
      const eligible = AllUnits().filter(u => u.playId !== attacker.playId && !IsLeaderUnit(u) && UnitTraits(u).some(t => leaderTraits.has(t)));
      return eligible.length === 0 ? continuation : optionalTarget("LAW_152", attacker.controller, eligible.map(u => u.playId),
        "Give an Experience token to a unit sharing a Trait with your leader?", { yesLabel: "Give XP", continuation });
    }
    case "HMW_041": { // Keeper of Skara Nal
      const keepers = GetHand(attacker.controller).filter(c => CardTitle(c.cardId) === CardTitle("HMW_041")).length;
      return keepers < 2 ? continuation : { type: "ability-option", cardId: "HMW_041", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Discard 2 Keepers of Skara Nal for +15/+0 and Overwhelm?", yesLabel: "Discard 2", noLabel: "Skip", onYes: null, continuation };
    }
    case "SHD_088": { // Ephant Mon — "Choose an enemy non-leader unit that attacked your base this phase."
      const game088 = GetGame();
      if (!game088) return continuation;
      const gs = game088.currentGameState;
      const mine = GetUnitsForPlayer(attacker.controller);
      const prey = EnemyNonLeadersThatAttackedBase(attacker.controller)
        .filter(p => mine.some(u => UnitArenaOf(gs, u.playId) === UnitArenaOf(gs, p.playId)));
      return prey.length === 0 ? continuation : mandatoryTarget("SHD_088", attacker.controller, prey.map(u => u.playId), continuation);
    }
    case "LOF_068": // Luthen Rael — "On Attack: Search the top 5 cards of your deck for an Item upgrade, reveal it, and draw it."
      return searchDeck("LOF_068", attacker.controller, 5, "draw",
        { filter: { type: "Upgrade", trait: "Item" }, maxChoices: 1, continuation }) ?? continuation;
    case "LAW_194": { // Doctor Aphra
      const game194 = GetGame();
      return game194 ? buildDiscardThreeReturn(game194.currentGameState, game194.gameLog, attacker.controller, "LAW_194", continuation) : continuation;
    }
    case "LAW_237": { // Qui-Gon Jinn — shared with his When Played.
      const game237 = GetGame();
      return game237 ? buildLookThreeDiscard(game237.currentGameState, attacker.controller, continuation) : continuation;
    }
    case "TS26_38": // Dooku's Solar Sailer — shared with its When Played.
      return solarSailerXp(attacker.controller, attacker.playId, continuation);
    case "IC27_081": { // Mace Windu (Dropping By) — "On Attack: Give an Experience token to this unit."
                       // Lands before damage, so the token's +1/+1 counts in this attack.
      const game081 = GetGame();
      if (game081) GiveExperienceTokens(game081.currentGameState, attacker, 1, game081.gameLog, attacker.controller, "IC27_081");
      return continuation;
    }
    case "SEC_045": { // Senator Chuchi — "On Attack: Give another friendly Official unit Restore 2 for this phase."
      const officials = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId && TraitContains(u.cardId, "Official", attacker.controller, u.playId));
      if (officials.length === 0) return continuation;
      return mandatoryTarget("SEC_045", attacker.controller, officials.map(u => u.playId), continuation);
    }
    case "SEC_171": // Punishing One — "When Played/On Attack: You may deal 1 damage to a unit."
      return optionalTarget("SEC_171", attacker.controller, AllUnits().map(u => u.playId),
        "Deal 1 damage to a unit?", { yesLabel: "Deal 1", continuation });
    case "LAW_236":   // Bix Caleen — may discard for a Credit
    case "SEC_198": { // Bail Organa — may discard for a Spy
      const me = attacker.controller;
      if (GetHand(me).length === 0) return continuation;
      const reward = sourceCardId === "LAW_236" ? { thenCreateCreditFor: me } : { thenCreateSpyFor: me };
      return { type: "ability-option", cardId: sourceCardId, player: me, sourcePlayId: attacker.playId,
        helperText: `Discard a card to create a ${sourceCardId === "LAW_236" ? "Credit" : "Spy"} token?`, yesLabel: "Discard", noLabel: "Skip",
        onYes: { type: "discard-from-hand", targetPlayer: me, count: 1, ...reward, continuation }, continuation } satisfies AbilityOptionPending;
    }
    case "LOF_046": { // Ezra Bridger — Experience to another Creature or Spectre unit.
      const kin = AllUnits().filter(u => u.playId !== attacker.playId
        && (TraitContains(u.cardId, "Creature", u.controller, u.playId) || TraitContains(u.cardId, "Spectre", u.controller, u.playId)));
      return kin.length === 0 ? continuation : optionalTarget("LOF_046", attacker.controller, kin.map(u => u.playId),
        "Give an Experience token to a Creature or Spectre unit?", { yesLabel: "Give XP", continuation });
    }
    case "LOF_258": { // Peli Motto — Experience to a friendly Vehicle or Droid unit.
      const machines = GetUnitsForPlayer(attacker.controller).filter(u =>
        TraitContains(u.cardId, "Vehicle", attacker.controller, u.playId) || TraitContains(u.cardId, "Droid", attacker.controller, u.playId));
      return machines.length === 0 ? continuation : mandatoryTarget("LOF_258", attacker.controller, machines.map(u => u.playId), continuation);
    }
    case "SEC_142": // Fulminatrix
      return AllGroundUnits().length === 0 ? continuation : optionalTarget("SEC_142", attacker.controller, AllGroundUnits().map(u => u.playId),
        "Deal 4 damage to a ground unit?", { yesLabel: "Deal 4", continuation });
    case "LAW_228": { // Canyon Frontrunner — "If no other units have attacked this phase, you may give a unit –2/–0."
      const others = GetGame()!.currentGameState.roundState.unitsAttackedThisPhase.some(e => e.playId !== attacker.playId);
      return others ? continuation : optionalTarget("LAW_228", attacker.controller, AllUnits().map(u => u.playId),
        "Give a unit –2/–0 for this phase?", { yesLabel: "Weaken", continuation });
    }
    case "SEC_162": { // Crosshair — 1 to another friendly unit; if you do, 2 to the defending player's base.
      const allies = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId);
      return allies.length === 0 ? continuation : optionalTarget("SEC_162", attacker.controller, allies.map(u => u.playId),
        "Deal 1 damage to another friendly unit to deal 2 to the defending base?", { yesLabel: "Fire", continuation });
    }
    case "SEC_208": // Hunter — resolved in applyAutoOnAttackEffects.
      return continuation;
    case "SEC_248": // B2EMO — "You may disclose HeroismHeroism. If you do, give a unit Sentinel for this phase."
      if (!CanDisclose(attacker.controller, ["Heroism", "Heroism"])) return continuation;
      return { type: "ability-option", cardId: "SEC_248", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Disclose HeroismHeroism to give a unit Sentinel?", yesLabel: "Disclose", noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId: "SEC_248", player: attacker.controller, continuation }, continuation } satisfies AbilityOptionPending;
    case "SHD_246": { // Grey Squadron Y-Wing — the opponent names their unit or base; you may deal 2 to it.
      const foe = GetOtherPlayer(attacker.controller);
      return { type: "ability-target", cardId: "SHD_246_pick", player: foe, helperText: `${CardTitle("SHD_246")}: choose a unit or base you control.`,
        fromPlayIds: [...GetUnitsForPlayer(foe).map(u => u.playId), `player${foe}.base`],
        continuation: { type: "ability-option", cardId: "SHD_246_deal", player: attacker.controller, helperText: `${CardTitle("SHD_246")}: deal 2 damage to it?`,
          yesLabel: "Deal 2", noLabel: "Skip", onYes: null, continuation } } satisfies AbilityTargetPending;
    }
    case "LOF_065": // Watto — the opponent picks: you get an Experience token, or you draw.
      return { type: "ability-option", cardId: "LOF_065", player: GetOtherPlayer(attacker.controller), sourcePlayId: attacker.playId,
        helperText: "Watto: give your opponent an Experience token, or let them draw a card?", yesLabel: "Experience", noLabel: "Draw",
        onYes: null, continuation } satisfies AbilityOptionPending;
    case "LOF_184": // Second Sister
      return { type: "ability-option", cardId: "LOF_184", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Discard 2 cards from your deck?", yesLabel: "Discard", noLabel: "Skip", onYes: null, continuation } satisfies AbilityOptionPending;
    case "SEC_190": { // Soulless One
      const needs = ["Cunning", "Cunning", "Villainy"];
      if (!CanDisclose(attacker.controller, needs)) return continuation;
      return { type: "ability-option", cardId: "SEC_190", player: attacker.controller, helperText: "Disclose CunningCunningVillainy to ready 2 resources?",
        yesLabel: "Disclose", noLabel: "Skip", onYes: { type: "play-from-hand", cardId: "SEC_190", player: attacker.controller, discloseNeeds: needs, continuation },
        continuation } satisfies AbilityOptionPending;
    }
    case "SEC_219": { // Ebon Hawk — disclose Heroism and/or Villainy.
      const me = attacker.controller;
      const options = [
        ...(CanDisclose(me, ["Heroism"]) ? [{ id: "heroism", label: "Heroism: +2/+0" }] : []),
        ...(CanDisclose(me, ["Villainy"]) ? [{ id: "villainy", label: "Villainy: defender –4/–0" }] : []),
        ...(CanDisclose(me, ["Heroism", "Villainy"]) ? [{ id: "both", label: "Both" }] : []),
      ];
      return options.length === 0 ? continuation : { type: "choose-one", cardId: "SEC_219", player: me,
        options: [...options, { id: "none", label: "Disclose nothing" }], data: { sourcePlayId: attacker.playId }, continuation };
    }
    case "TWI_151": { // Resolute
      const foes = GetUnitsForPlayer(GetOtherPlayer(attacker.controller));
      return foes.length === 0 ? continuation : mandatoryTarget("TWI_151", attacker.controller, foes.map(u => u.playId), continuation);
    }
    case "TWI_179": { // Soulless One — exhaust a friendly Droid unit or General Grievous for +2/+0.
      const helpers = GetUnitsForPlayer(attacker.controller, true).filter(u => u.playId !== attacker.playId
        && (TraitContains(u.cardId, "Droid", attacker.controller, u.playId) || CardTitle(u.cardId) === "General Grievous"));
      return helpers.length === 0 ? continuation : optionalTarget("TWI_179", attacker.controller, helpers.map(u => u.playId),
        "Exhaust a Droid or Grievous for +2/+0?", { yesLabel: "Exhaust", sourcePlayId: attacker.playId, continuation });
    }
    case "TWI_195": // Sabine Wren — discard; no shared aspect with your base means 2 to a ground unit.
      return { type: "ability-option", cardId: "TWI_195", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Discard a card from your deck?", yesLabel: "Discard", noLabel: "Skip", onYes: null, continuation } satisfies AbilityOptionPending;
    case "TWI_234": { // The Invisible Hand — 1 base damage per Separatist exhausted.
      const crew = GetUnitsForPlayer(attacker.controller, true)
        .filter(u => u.playId !== attacker.playId && TraitContains(u.cardId, "Separatist", attacker.controller, u.playId));
      return crew.length === 0 ? continuation : { type: "budget-select", cardId: "TWI_234", player: attacker.controller,
        eligiblePlayIds: crew.map(u => u.playId), continuation };
    }
    case "LOF_106": { // Acclamator Assault Ship — "You may give another unit +5/+5 for this phase."
      const others = AllUnits().filter(u => u.playId !== attacker.playId);
      return others.length === 0 ? continuation : optionalTarget("LOF_106", attacker.controller, others.map(u => u.playId),
        "Give another unit +5/+5?", { yesLabel: "Buff", continuation });
    }
    case "LOF_144": { // Jedi Starfighter — "You may deal 1 damage to a space unit."
      const space = AllSpaceUnits();
      return space.length === 0 ? continuation : optionalTarget("LOF_144", attacker.controller, space.map(u => u.playId),
        "Deal 1 damage to a space unit?", { yesLabel: "Deal 1", continuation });
    }
    case "LOF_160": // Merrin — "You may discard a card from your hand. If you do, deal 2 damage to a unit."
      if (GetHand(attacker.controller).length === 0) return continuation;
      return { type: "ability-option", cardId: "LOF_160", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Discard a card to deal 2 damage to a unit?", yesLabel: "Discard", noLabel: "Skip",
        onYes: { type: "discard-from-hand", targetPlayer: attacker.controller, count: 1,
          continuation: mandatoryTarget("LOF_160", attacker.controller, AllUnits().map(u => u.playId), continuation) },
        continuation } satisfies AbilityOptionPending;
    case "LOF_163": // Quinlan Vos — "If this unit has 6 or more power, you may deal 2 damage to an enemy base."
      if (attacker.CurrentPower(true) < 6) return continuation;
      return { type: "ability-option", cardId: "LOF_163", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Deal 2 damage to the enemy base?", yesLabel: "Deal 2", noLabel: "Skip", onYes: null, continuation } satisfies AbilityOptionPending;
    case "LOF_165": { // Asajj Ventress — another friendly Force unit gets +2/+0.
      const force = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId && TraitContains(u.cardId, "Force", attacker.controller, u.playId));
      return force.length === 0 ? continuation : mandatoryTarget("LOF_165", attacker.controller, force.map(u => u.playId), continuation);
    }
    case "LOF_170": // Bendu — resolved in applyAutoOnAttackEffects, which sweeps the units it kills.
      return continuation;
    case "SEC_137": // Dryden Vos — "You may double this unit's power for this attack…"
      return { type: "ability-option", cardId: "SEC_137", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Double this unit's power? It won't ready next regroup.", yesLabel: "Double", noLabel: "Skip",
        onYes: null, continuation } satisfies AbilityOptionPending;
    case "SEC_164": { // Warrior of Clan Ordo — "You may disclose Aggression. If you don't, deal 2 damage to your base."
      const me = attacker.controller;
      if (!CanDisclose(me, ["Aggression"])) {
        DealDamageToBase(GetGame()!.currentGameState, me, 2, me, false, attacker.playId);
        return continuation;
      }
      return { type: "ability-option", cardId: "SEC_164", player: me, sourcePlayId: attacker.playId,
        helperText: "Disclose Aggression? Otherwise take 2 damage.", yesLabel: "Disclose", noLabel: "Take 2",
        onYes: { type: "play-from-hand", cardId: "SEC_164", player: me, continuation }, continuation } satisfies AbilityOptionPending;
    }
    case "IC27_106": { // Kylo Ren (Relentless) — "On Attack: If this is the first time this unit has
                       // attacked this phase, ready him." The attack ledger is written after On Attack
                       // resolves, so no entry for him yet means this is his first. The ready itself
                       // must follow the attack's exhaust: it rides the same marker as JTL_157.
      const game106 = GetGame();
      if (!game106) return continuation;
      const gs106 = game106.currentGameState;
      if (!gs106.roundState.unitsAttackedThisPhase.some(e => e.playId === attacker.playId)) {
        gs106.currentEffects.push({ cardId: "JTL_157_ready", duration: "ForAttack", affectedPlayer: attacker.controller, targetPlayId: attacker.playId });
      }
      return continuation;
    }
    case "IC27_113": { // Ezra Bridger (Down With the Freedom) — "On Attack: Give another friendly
                       // Heroism unit Raid 2 for this phase." Mandatory; either arena.
      const heroes113 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId && CardAspects(u.cardId).includes("Heroism"));
      if (heroes113.length === 0) return continuation;
      return mandatoryTarget("IC27_113", attacker.controller, heroes113.map(u => u.playId), continuation);
    }
    case "IC27_126": { // Saw Gerrera (For the Cause) — "On Attack: You may double another friendly
                       // unit's power for this phase."
      const others126 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId);
      if (others126.length === 0) return continuation;
      return optionalTarget("IC27_126", attacker.controller, others126.map(u => u.playId),
        "Double another friendly unit's power for this phase?", { yesLabel: "Double", continuation });
    }
    case "IC27_145": { // Poggle the Lesser (Secret Designs) — "On Attack: You may pay 1 resource and
                       // discard a card from your hand. If you do, the next card you play this phase
                       // costs 3 resources less." Both halves are costs: no card in hand, no offer.
      const game145 = GetGame();
      if (!game145 || GetPlayer(game145.currentGameState, attacker.controller).hand.length === 0) return continuation;
      return optionalPayResource("IC27_145", attacker.controller,
        "Pay 1 resource and discard a card so the next card you play this phase costs 3 less?",
        { continuation }) ?? continuation;
    }
    case "IC27_151": // R2-D2 (The First Protagonist) — "On Attack: Choose one: …"
      return buildR2D2FirstProtagonistChoice(attacker.controller, continuation);
    case "IC27_084": // Negotiator — "On Attack/When Defeated: Resource the top card of your deck.
                     // Then, you may return a friendly resource to its owner's hand."
      return negotiatorResourceShuffle(attacker.controller, continuation);
    case "ASH_189": { // Emperor's Messenger — "On Attack: Ready a resource." Mandatory and
                      // targetless: resources are interchangeable, so ready the first exhausted one.
      const game189 = GetGame();
      if (!game189) return continuation;
      const player189 = attacker.controller === 1
        ? game189.currentGameState.player1
        : game189.currentGameState.player2;
      const exhausted189 = player189.resources.find(r => !r.ready);
      if (exhausted189) {
        exhausted189.ready = true;
        game189.gameLog.push(`${CardTitle("ASH_189")}: readied a resource.`);
      }
      return continuation;
    }
    case "HMW_005": { // Jar Jar Binks (deployed) — "On Attack: If you gave a token upgrade to a unit
                      // this phase, you may deal 1 damage to a unit and heal 1 damage from a base."
                      // No offer when the condition is unmet; declining skips both halves.
      const game005 = GetGame();
      if (!game005 || !PlayerGaveTokenUpgradeThisPhase(game005.currentGameState, attacker.controller)) return continuation;
      return {
        type: "ability-option",
        cardId: "HMW_005_onAttack",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Deal 1 damage to a unit and heal 1 damage from a base?",
        yesLabel: "Yes",
        noLabel: "Skip",
        onYes: buildJarJarDamageAndHeal(attacker.controller, continuation),
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "JTL_157": { // Relentless Firespray — "On Attack: Ready this unit. Use this ability only once
                      // each round." The attacker is exhausted AFTER its On Attack abilities, so this
                      // leaves a ForAttack marker that resolveAttack honours right after that exhaust.
                      // The once-per-round use is tracked per copy (it isn't unique).
      const game157 = GetGame();
      if (!game157) return continuation;
      const effects157 = game157.currentGameState.currentEffects;
      if (effects157.some(e => e.cardId === "JTL_157_used" && e.targetPlayId === attacker.playId)) {
        return continuation;
      }
      effects157.push(
        { cardId: "JTL_157_used", duration: "Round", affectedPlayer: attacker.controller, targetPlayId: attacker.playId },
        { cardId: "JTL_157_ready", duration: "ForAttack", affectedPlayer: attacker.controller, targetPlayId: attacker.playId },
      );
      return continuation;
    }
    case "IBH_053": // Darth Vader (deployed) — On Attack: Deal 2 damage to a base. (Mandatory, either base.)
    case "LAW_181": // Cloud-Rider Veteran — same text.
      return {
        type: "ability-target",
        cardId: `${sourceCardId}_onAttack`,
        player: attacker.controller,
        fromPlayIds: [],
        fromZones: ["Base"],
        continuation,
      };
    case "IBH_001": { // Leia Organa (deployed) — On Attack: Heal 1 from a friendly unit and 1 from another.
      const friendly001 = GetUnitsForPlayer(attacker.controller);
      if (friendly001.length === 0) return continuation;
      return {
        type: "ability-target",
        cardId: "IBH_001_onAttack_a",
        player: attacker.controller,
        fromPlayIds: friendly001.map(u => u.playId),
        continuation,
      };
    }
    case "IBH_006": // Rebellion Y-Wing — On Attack: Deal 1 damage to a base. (Mandatory, either base.)
    case "IBH_024":
    case "IBH_032":
      return {
        type: "ability-target",
        cardId: sourceCardId,
        player: attacker.controller,
        fromPlayIds: [],
        fromZones: ["Base"],
        continuation,
      };
    case "IC27_161": // reprint of IBH_010
    case "IBH_010": // Han Solo — On Attack: The defender gets -2/-0 for this attack. (Same as LOF_014.)
    case "IBH_042": {
      if (continuation.target.type === "unit") {
        const game010 = GetGame();
        const def010 = AllUnits().find(u => u.playId === (continuation.target as { playId: string }).playId);
        if (game010 && def010) {
          GivePowerMod(sourceCardId, def010, -2, "ForAttack", game010.gameLog);
          game010.gameLog.push(`${CardTitle(sourceCardId)}: defender gets -2/-0 for this attack.`);
        }
      }
      return continuation;
    }
    case "IC27_020": // reprint of IBH_060
    case "IBH_060": // Admiral Piett — On Attack: If you control an Aggression unit, draw a card. (Mandatory.)
    case "IBH_065": {
      const game060 = GetGame();
      if (game060 && PlayerHasUnitWithAspectInPlay(attacker.controller, "Aggression")) {
        DrawCardForPlayer(game060.currentGameState, game060.gameLog, attacker.controller);
        game060.gameLog.push(`${CardTitle(sourceCardId)}: drew a card.`);
      }
      return continuation;
    }
    case "HMW_014": { // Wicket (deployed) — On Attack: If you control a unit that costs 3 or less,
                      // draw a card. Mandatory. Wicket himself costs 4, so he never satisfies his
                      // own condition — it takes a genuinely cheap friend elsewhere on the board.
      const game014 = GetGame();
      if (!game014) return continuation;
      const cheap014 = GetUnitsForPlayer(attacker.controller).some(u => (CardCost(u.cardId) ?? 0) <= 3);
      if (cheap014) {
        DrawCardForPlayer(game014.currentGameState, game014.gameLog, attacker.controller);
        game014.gameLog.push(`${CardTitle(sourceCardId)}: drew a card.`);
      }
      return continuation;
    }
    case "HMW_061": { // Director Krennic (The Work Has Stalled) — On Attack: If your base is
                      // upgraded, draw a card. Mandatory; "upgraded" is any Fortify upgrade.
      const game061 = GetGame();
      if (game061 && (GetPlayer(game061.currentGameState, attacker.controller).base.upgrades ?? []).length > 0) {
        DrawCardForPlayer(game061.currentGameState, game061.gameLog, attacker.controller);
        game061.gameLog.push(`${CardTitle(sourceCardId)}: drew a card.`);
      }
      return continuation;
    }
    case "TWI_187": { // Cad Bane — "The defending player may rescue a card they own guarded by this
                      // unit. If they do, draw 2 cards."
                      //
                      // The prompt belongs to the DEFENDER (they choose), but the two cards go to
                      // Cad Bane's controller — "draw 2 cards" is the ability's controller drawing,
                      // not the rescuer.
      const game187 = GetGame();
      if (!game187) return continuation;
      const held187 = attacker.captives ?? [];
      const defender187 = continuation.target.type === "base"
        ? continuation.target.player
        : GetUnitByPlayId(game187.currentGameState, continuation.target.playId)?.controller
          ?? GetOtherPlayer(attacker.controller);
      // "a card THEY OWN" — a captive owned by someone else is not theirs to rescue.
      if (!held187.some(c => c.owner === defender187)) return continuation;
      return {
        type: "ability-option",
        cardId: "TWI_187",
        player: defender187,
        sourcePlayId: attacker.playId,
        helperText: "Rescue your captured card? (the opponent draws 2 cards)",
        yesLabel: "Rescue",
        noLabel: "Decline",
        onYes: null,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "IBH_011":
    case "IBH_049": { // R2-D2 — with a Command unit, exhaust an enemy ground unit that costs 4 or less.
      const me = attacker.controller;
      if (!GetUnitsForPlayer(me).some(u => CardAspects(u.cardId)?.includes("Command"))) return continuation;
      const cheap = GetUnitsForPlayer(GetOtherPlayer(me))
        .filter(u => UnitArenaOf(GetGame()!.currentGameState, u.playId) === "Ground" && (CardCost(u.cardId) ?? 0) <= 4);
      return cheap.length > 0
        ? mandatoryTarget(attacker.cardId, me, cheap.map(u => u.playId), continuation)
        : continuation;
    }
    case "LAW_155": { // Getaway Freighter — a Credit while you control a ground unit.
      const game155 = GetGame();
      if (game155 && GetUnitsForPlayer(attacker.controller).some(u => UnitArenaOf(GetGame()!.currentGameState, u.playId) === "Ground")) {
        CreateCreditToken(game155.currentGameState, attacker.controller, game155.gameLog, "LAW_155");
      }
      return continuation;
    }
    case "TWI_202": // Jar Jar Binks (Foolish Gungan) — resolved in applyAutoOnAttackEffects, which sweeps what it kills.
      return continuation;
    case "TS26_29": { // Ziton Moj — "For each player, deal 1 damage to a unit that player controls." Both picks are the attacker's.
      const mine29 = GetUnitsForPlayer(attacker.controller).map(u => u.playId);
      const theirs29 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).map(u => u.playId);
      const second29: PendingResolution = theirs29.length > 0
        ? mandatoryUnitTarget("TS26_29", attacker.controller, theirs29, continuation) : continuation;
      return mine29.length > 0 ? mandatoryUnitTarget("TS26_29", attacker.controller, mine29, second29) : second29;
    }
    case "TS26_75": { // Jango Fett — "Give an enemy unit –3/–0 for this phase."
      const foes75 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).map(u => u.playId);
      return foes75.length > 0 ? mandatoryUnitTarget("TS26_75", attacker.controller, foes75, continuation) : continuation;
    }
    case "TS26_49": // Separatist Council — "Choose one: Create a Battle Droid token / 2 Experience on a Battle Droid token."
      return buildSeparatistCouncil(attacker.controller, continuation);
    case "TWI_185": { // Ziro the Hutt — "For each opponent, you may exhaust a resource that player controls."
      const gs185 = GetGame()?.currentGameState;
      if (!gs185 || !GetPlayer(gs185, GetOtherPlayer(attacker.controller)).resources.some(r => r.ready)) return continuation;
      return { type: "ability-option", cardId: "TWI_185_resource", player: attacker.controller, helperText: "Exhaust an opponent's resource?",
        yesLabel: "Exhaust", noLabel: "Skip", onYes: null, continuation } satisfies AbilityOptionPending;
    }
    case "SEC_185": { // Screeching TIE Fighter — "You may choose a ground unit. It loses its keywords for this phase."
      const gs185s = GetGame()?.currentGameState;
      const ground185 = gs185s ? AllUnits().filter(u => UnitArenaOf(gs185s, u.playId) === "Ground") : [];
      return ground185.length > 0
        ? optionalTarget("SEC_185", attacker.controller, ground185.map(u => u.playId), "Make a ground unit lose its keywords?", { yesLabel: "Choose", continuation })
        : continuation;
    }
    case "TS26_43": { // Wartime Refugee — the opponent heals 1 damage from their base.
      const game43 = GetGame();
      if (game43) HealBaseForPlayer(game43.currentGameState, GetOtherPlayer(attacker.controller), 1, game43.gameLog, "TS26_43");
      return continuation;
    }
    case "TS26_66": { // Wartime Pirate — an opponent deals 1 damage to a unit.
      const units66 = AllUnits();
      return units66.length > 0
        ? mandatoryTarget("TS26_66", GetOtherPlayer(attacker.controller), units66.map(u => u.playId), continuation)
        : continuation;
    }
    case "LAW_104": { // Bodhi Rook — "You may give a friendly Rebel unit Sentinel for this phase."
      const rebels = GetUnitsForPlayer(attacker.controller)
        .filter(u => TraitContains(u.cardId, "Rebel", attacker.controller, u.playId));
      return rebels.length > 0
        ? optionalTarget("LAW_104", attacker.controller, rebels.map(u => u.playId), "Give a friendly Rebel unit Sentinel?", { yesLabel: "Give Sentinel", continuation })
        : continuation;
    }
    case "LAW_192": { // Bracca Shipbreaker — discard a card from your deck.
      const game192 = GetGame();
      if (game192) DiscardFromTopOfDeck(game192.currentGameState, attacker.controller, 1, game192.gameLog, "LAW_192");
      return continuation;
    }
    case "LAW_197": { // Shifty Suspects — bases can't be healed for this phase.
      const game197 = GetGame();
      if (game197) game197.currentGameState.currentEffects.push({ cardId: WOLFFE_NO_BASE_HEAL, duration: "Phase", affectedPlayer: attacker.controller });
      return continuation;
    }
    case "LAW_258": { // Criminal Contact — "You may pay 2 resources. If you do, create a Credit token."
      const gs258 = GetGame()?.currentGameState;
      if (!gs258 || spendableFor(gs258, attacker.controller) < 2) return continuation;
      return {
        type: "ability-option", cardId: "LAW_258", player: attacker.controller, helperText: "Pay 2 resources to create a Credit token?",
        yesLabel: "Pay 2", noLabel: "Skip", onYes: null, continuation,
      } satisfies AbilityOptionPending;
    }
    case "SEC_115": { // Taylander Shuttle — a Spy while you have the initiative.
      const game115 = GetGame();
      if (game115 && InitiativePlayer() === attacker.controller) {
        CreateSpy(game115.currentGameState, attacker.controller, game115.gameLog, "SEC_115");
      }
      return continuation;
    }
    case "LAW_115": // reprint of SHD_057
    case "SHD_057": { // Rickety Quadjumper — "You may reveal the top card of your deck. If it's not
                      // a unit, give an Experience token to another unit."
                      // Offered whenever there IS a top card: the reveal is the "may", and the
                      // grant is a condition on what turns up, not a precondition of asking.
      const game057 = GetGame();
      if (!game057) return continuation;
      if (GetPlayer(game057.currentGameState, attacker.controller).deck.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "SHD_057",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Reveal the top card of your deck?",
        yesLabel: "Reveal",
        noLabel: "Skip",
        onYes: null,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "JTL_200": { // Shuttle Tydirium (Fly Casual) — "Discard a card from your deck. If it has an odd cost,
                      // you may give an Experience token to another unit." The discard is mandatory.
      const game200 = GetGame();
      if (!game200) return continuation;
      const discarded200 = DiscardFromTopOfDeck(game200.currentGameState, attacker.controller, 1, game200.gameLog, "JTL_200");
      if (discarded200.length === 0) return continuation;
      if ((CardCost(discarded200[0]) ?? 0) % 2 === 0) return continuation;
      const others200 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others200.length === 0) return continuation;
      return optionalTarget("JTL_200", attacker.controller, others200.map(u => u.playId),
        "Give an Experience token to another unit?", { yesLabel: "Give Experience", continuation });
    }
    case "JTL_238": { // Sith Trooper — "This unit gets +1/+0 for this attack for each damaged unit the
                      // defending player controls." Counted now, before any damage is dealt.
      const game238 = GetGame();
      if (!game238) return continuation;
      const damaged238 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(u => u.damage > 0).length;
      if (damaged238 > 0) GivePowerMod("JTL_238", attacker, damaged238, "ForAttack", game238.gameLog);
      return continuation;
    }
    case "LAW_062": { // Defiant Hammerhead — "If this unit is attacking a unit, you may give it +4/+0 for
                      // this attack. If you do, defeat it after completing this attack." The Yes branch
                      // lives in applyAbilityOptionEffect.
      if (continuation.target.type !== "unit") return continuation;
      return {
        type: "ability-option",
        cardId: "LAW_062",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Give this unit +4/+0 for this attack? It is defeated after the attack.",
        yesLabel: "+4/+0",
        noLabel: "Skip",
        onYes: null,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "LAW_087": { // Jango Fett (Wily Mercenary) — "On Attack: If this unit is upgraded, exhaust an enemy unit."
                      // His own Shield token counts as an upgrade.
      if (attacker.upgrades.length === 0) return continuation;
      const enemies087 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller));
      if (enemies087.length === 0) return continuation;
      return mandatoryTarget("LAW_087", attacker.controller, enemies087.map(u => u.playId), continuation);
    }
    case "IC27_137": // reprint of SHD_183
    case "SHD_183": { // Kintan Intimidator — "Exhaust the defender."
                      // The defender is whatever this attack targeted; attacking a base has none.
      if (continuation.target.type !== "unit") return continuation;
      const defender183 = GetUnitByPlayId(GetGame()!.currentGameState, continuation.target.playId);
      if (defender183) {
        ExhaustUnitByAbility(defender183, attacker.controller);
        GetGame()!.gameLog.push(`${CardTitle("SHD_183")}: exhausted ${CardTitle(defender183.cardId)}.`);
      }
      return continuation;
    }
    case "IC27_007": // Asajj Ventress (deployed) — "On Attack: You may ready a resource."
    case "SHD_199": // Coruscant Dissident — "You may ready a resource."
    case "HMW_209": { // Corona Squadron X-Wing — same text.
                      // Not offered with nothing exhausted: an offer that cannot do anything is
                      // just a click.
      const game199 = GetGame();
      if (!game199) return continuation;
      const exhausted199 = GetPlayer(game199.currentGameState, attacker.controller).resources.some(r => !r.ready);
      if (!exhausted199) return continuation;
      return {
        type: "ability-option",
        cardId: sourceCardId,
        player: attacker.controller,
        helperText: "Ready a resource?",
        yesLabel: "Ready",
        noLabel: "Skip",
        onYes: null,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "HMW_064": { // Scorch, Imperial Commando — On Attack: You may deal 1 damage to an upgraded
                      // unit. Either side's units qualify, and tokens are upgrades, so the filter
                      // is just "carries anything".
      const upgraded064 = AllUnits().filter(u => (u.upgrades ?? []).length > 0);
      if (upgraded064.length === 0) return continuation;
      return optionalTarget("HMW_064", attacker.controller, upgraded064.map(u => u.playId),
        "Deal 1 damage to an upgraded unit?", { yesLabel: "Deal 1 damage", continuation });
    }
    case "ASH_157": { // Danger Squadron Wingmen — On Attack: may give an Advantage token to another unit.
      const others157 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others157.length === 0) return continuation;
      return optionalTarget("ASH_157", attacker.controller, others157.map(u => u.playId),
        "Give an Advantage token to another unit?", { yesLabel: "Give token", continuation });
    }
    case "ASH_149": { // Eviscerator — same effect as its When Played: give 2 Advantage tokens to
                      // each other friendly unit.
      const game149 = GetGame();
      if (game149) {
        for (const u of GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId)) {
          GiveAdvantageTokens(game149.currentGameState, u, 2, game149.gameLog, attacker.controller, "ASH_149");
        }
      }
      return continuation;
    }
    // ASH_172 Razor Crest and IC27_006 Luke Skywalker (deployed), word for word: "On Attack: You
    // may discard a card from your hand. If you do, this unit gets +2/+0 for this attack."
    case "ASH_172":
    case "IC27_006": {
      if (GetHand(attacker.controller).length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: sourceCardId,
        player: attacker.controller,
        helperText: "Discard a card from hand for +2/+0 this attack?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: {
          type: "discard-from-hand",
          targetPlayer: attacker.controller,
          count: 1,
          continuation,
          thenAttackBuff: { cardId: sourceCardId, playId: attacker.playId, amount: 2 },
        },
        continuation,
      };
    }
    case "ASH_146": { // Justifier — same effect as its When Played.
      const allUnits146 = AllUnits();
      if (allUnits146.length === 0) return continuation;
      return optionalTarget("ASH_146", attacker.controller, allUnits146.map(u => u.playId),
        "Deal 1 damage to a unit?", { yesLabel: "Deal 1", continuation });
    }
    case "ASH_132": { // Queen Soruna — same effect as its When Played.
      if (!GetHand(attacker.controller).some(c => CardType(c.cardId) === "Unit")) return continuation;
      return {
        type: "ability-option",
        player: attacker.controller,
        cardId: "ASH_132",
        sourcePlayId: attacker.playId,
        helperText: "Reveal a unit from your hand to deal 3 damage to a unit with the same cost?",
        yesLabel: "Reveal",
        noLabel: "Skip",
        onYes: {
          type: "play-from-hand",
          cardId: "ASH_132",
          player: attacker.controller,
          continuation,
        },
        continuation,
      };
    }
    case "SHD_153": { // Poe Dameron — "On Attack: Discard up to 3 cards from your hand. For each
                      // card discarded this way, choose a different option." The discard step is
                      // "up to", so it can end early; the mode chain then runs once per discard.
      const hand153 = GetHand(attacker.controller);
      if (hand153.length === 0) return continuation; // nothing to discard — the whole ability fizzles
      return {
        type: "discard-from-hand",
        targetPlayer: attacker.controller,
        count: Math.min(3, hand153.length),
        upTo: true,
        thenChooseModes: "SHD_153",
        discardedSoFar: 0,
        continuation,
      } satisfies DiscardFromHandPending;
    }
    case "LAW_095": { // Finn (Looking Closer) — "On Attack: You may give a Shield token to a non-unique unit."
      const nonUnique095 = AllUnits().filter(u => !CardIsUnique(u.cardId));
      if (nonUnique095.length === 0) return continuation;
      return optionalTarget("LAW_095", attacker.controller, nonUnique095.map(u => u.playId),
        "Give a Shield token to a non-unique unit?", { yesLabel: "Give Shield", continuation });
    }
    case "LAW_107": { // Swoop Bike Marauder — "On Attack: Draw a card."
      const game107 = GetGame();
      if (game107) DrawCardForPlayer(game107.currentGameState, game107.gameLog, attacker.controller);
      return continuation;
    }
    case "LAW_158": { // Khetanna — "When Played/On Attack: The next Underworld unit you play this phase costs 1 resource less."
      GetGame()?.currentGameState.currentEffects.push({ cardId: "LAW_158_next_underworld", duration: "Phase", affectedPlayer: attacker.controller });
      return continuation;
    }
    case "LAW_163": { // The Sarlacc of Carkoon — "On Attack: Put a unit from your discard pile on the bottom of your deck.
                      // Deal damage equal to that unit's power to an enemy ground unit."
      const game163 = GetGame();
      if (!game163) return continuation;
      const units163 = GetPlayer(game163.currentGameState, attacker.controller).discard.filter(c => CardType(c.cardId) === "Unit");
      if (units163.length === 0) return continuation;
      return {
        type: "return-from-discard",
        cardId: "LAW_163",
        player: attacker.controller,
        maxCount: 1,
        eligiblePlayIds: units163.map(c => c.playId),
        continuation,
      } satisfies ReturnFromDiscardPending;
    }
    case "LAW_178": return law178Offer(attacker.controller, continuation);
    case "LAW_182": { // Weazel (Fighting Back) — "On Attack: Another friendly unit gains Raid 2 for this phase."
      const others182 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId);
      if (others182.length === 0) return continuation;
      return mandatoryTarget("LAW_182", attacker.controller, others182.map(u => u.playId), continuation);
    }
    case "LAW_184": { // Aerie (Cloud-Rider Dropship) — "On Attack: Deal 2 damage to an enemy ground unit and 2 damage to a base."
                      // Two mandatory halves, neither waiting on the other having a target.
      const enemyGround184 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(u => UnitArenaOf(GetGame()!.currentGameState, u.playId) === "Ground");
      const baseHalf184 = mandatoryTarget("LAW_184_base", attacker.controller, ["player1.base", "player2.base"], continuation);
      if (enemyGround184.length === 0) return baseHalf184;
      return mandatoryUnitTarget("LAW_184_unit", attacker.controller, enemyGround184.map(u => u.playId), baseHalf184);
    }
    case "LAW_191": return law191Offer(attacker.controller, continuation);
    case "LAW_221": { // Lieutenant Gorn (I Deserve Worse) — "On Attack: Take control of an enemy Credit token."
      const game221 = GetGame();
      if (!game221) return continuation;
      if (DefeatCreditTokens(game221.currentGameState, GetOtherPlayer(attacker.controller), 1, [], "LAW_221") > 0) {
        CreateCreditToken(game221.currentGameState, attacker.controller, game221.gameLog, "LAW_221");
        game221.gameLog.push(`${CardTitle("LAW_221")}: took control of an enemy Credit token.`);
      }
      return continuation;
    }
    case "LAW_224": return law224Offer(attacker.controller, continuation);
    case "LAW_064": { // Zuckuss (Dangerous) — "On Attack: If you control another Bounty Hunter unit, you may deal
                      // damage equal to this unit's power to a ground unit."
      const hasHunter064 = GetUnitsForPlayer(attacker.controller).some(u =>
        u.playId !== attacker.playId && TraitContains(u.cardId, "Bounty Hunter", u.controller, u.playId));
      if (!hasHunter064) return continuation;
      const ground064 = AllGroundUnits();
      if (ground064.length === 0) return continuation;
      return optionalTarget("LAW_064", attacker.controller, ground064.map(u => u.playId),
        "Deal damage equal to this unit's power to a ground unit?", { yesLabel: "Deal damage", sourcePlayId: attacker.playId, continuation });
    }
    case "LAW_068": { // Millennium Falcon (Dodging Patrols) — "On Attack: You may give a space unit –2/–0 for this
                      // phase. You may give a ground unit +2/+0 for this phase." Two independent offers.
      const ground068 = AllGroundUnits();
      const groundOffer068: PendingResolution | null = ground068.length === 0 ? continuation
        : optionalTarget("LAW_068_ground", attacker.controller, ground068.map(u => u.playId),
            "Give a ground unit +2/+0 for this phase?", { yesLabel: "Give +2/+0", continuation });
      const space068 = AllSpaceUnits();
      if (space068.length === 0) return groundOffer068;
      return optionalTarget("LAW_068_space", attacker.controller, space068.map(u => u.playId),
        "Give a space unit –2/–0 for this phase?", { yesLabel: "Give –2/–0", continuation: groundOffer068 });
    }
    case "LAW_076": { // Vult Skerris's Defender (Secret Project) — "On Attack: You may deal 1 damage to a space unit
                      // and exhaust it."
      const space076 = AllSpaceUnits();
      if (space076.length === 0) return continuation;
      return optionalTarget("LAW_076_oa", attacker.controller, space076.map(u => u.playId),
        "Deal 1 damage to a space unit and exhaust it?", { yesLabel: "Deal 1 & exhaust", continuation });
    }
    case "JTL_243": { // Quasar TIE Carrier — "On Attack: Create a TIE Fighter token."
      const game243 = GetGame();
      if (game243) CreateTieFighter(game243.currentGameState, attacker.controller, game243.gameLog, "JTL_243");
      return continuation;
    }
    case "LAW_037": { // Han Solo (Hibernation Sick) — "On Attack: Give an Experience token to this unit."
      const game037 = GetGame();
      if (game037) GiveExperienceTokens(game037.currentGameState, attacker, 1, game037.gameLog, attacker.controller, "LAW_037");
      return continuation;
    }
    case "LAW_032": { // Cad Bane (Now It's My Turn) — "On Attack: Defeat any number of friendly Credit
                      // tokens. Give an Experience token to this unit for each Credit defeated."
                      // Skipped with no Credits; the count prompt carries the unit's playId.
      const game032 = GetGame();
      const credits032 = game032 ? (GetPlayer(game032.currentGameState, attacker.controller).supplemental.creditTokens ?? 0) : 0;
      if (credits032 === 0) return continuation;
      return {
        type: "choose-one",
        cardId: "LAW_032_credits",
        player: attacker.controller,
        options: Array.from({ length: credits032 + 1 }, (_, n) => ({
          id: String(n),
          label: n === 0 ? "No Credit tokens" : `${n} Credit token${n > 1 ? "s" : ""}`,
        })),
        data: { cadBanePlayId: attacker.playId },
        continuation,
      } satisfies ChooseOnePending;
    }
    case "LAW_031": { // Bossk (Join Our Merry Band) — "On Attack: Give a unit +1/+1 for this phase.
                      // You may give a unit –1/–1 for this phase." Any unit for both halves — the
                      // same unit may be picked twice, and neither half waits on the other.
      const units031 = AllUnits();
      if (units031.length === 0) return continuation;
      const debuff031 = optionalTarget("LAW_031_debuff", attacker.controller, units031.map(u => u.playId),
        "Give a unit –1/–1 for this phase?", { yesLabel: "Give –1/–1", continuation });
      return mandatoryUnitTarget("LAW_031_buff", attacker.controller, units031.map(u => u.playId), debuff031);
    }
    case "JTL_240": // Fett's Firespray — the On Attack half of "When Played/On Attack: Deal 1 indirect
                    // damage to a player. If you control Boba Fett (as a unit, upgrade, or leader),
                    // deal 2 indirect damage instead."
      return {
        type: "choose-indirect-target",
        cardId: "JTL_240",
        sourcePlayer: attacker.controller,
        totalDamage: PlayerControlsCardWithTitle(attacker.controller, "Boba Fett") ? 2 : 1,
        continuation,
      } satisfies ChooseIndirectTargetPending;
    case "JTL_250": // Sabine's Masterpiece — one effect per aspect among the units you control.
      return buildSabinesMasterpiece(attacker.controller, continuation);
    case "SEC_087": { // Dedra Meero — "On Attack: Create a Spy token."
      const game087 = GetGame();
      if (game087) CreateSpy(game087.currentGameState, attacker.controller, game087.gameLog, "SEC_087");
      return continuation;
    }
    case "JTL_132": // First Order Stormtrooper — the On Attack half of "On Attack/When Defeated:
                    // Deal 1 indirect damage to a player."
      return {
        type: "choose-indirect-target",
        cardId: "JTL_132",
        sourcePlayer: attacker.controller,
        totalDamage: 1,
        continuation,
      } satisfies ChooseIndirectTargetPending;
    case "JTL_133": { // Allegiant General Pryde — "On Attack: If you have the initiative, deal 2
                      // indirect damage to a player."
      if (InitiativePlayer() !== attacker.controller) return continuation;
      return {
        type: "choose-indirect-target",
        cardId: "JTL_133",
        sourcePlayer: attacker.controller,
        totalDamage: 2,
        continuation,
      } satisfies ChooseIndirectTargetPending;
    }
    case "JTL_149": // Red Squadron Y-Wing — "On Attack: Deal 3 indirect damage to the DEFENDING PLAYER."
    case "JTL_237": { // TIE Bomber — same text. The defending player is whoever owns the attack's
                      // target, not simply the opponent.
      const target149 = continuation.target;
      const defender149: PlayerId = target149.type === "base"
        ? target149.player
        : (AllUnits().find(u => u.playId === target149.playId)?.controller
           ?? (attacker.controller === 1 ? 2 : 1));
      return buildIndirectDamage(sourceCardId, attacker.controller, defender149, 3, continuation, attacker.playId);
    }
    case "JTL_152": { // Tactical Heavy Bomber — "Deal indirect damage equal to this unit's power to the
                      // defending player. If a base is damaged this way, draw a card." Live power.
      const target152 = continuation.target;
      const defender152: PlayerId = target152.type === "base"
        ? target152.player
        : (AllUnits().find(u => u.playId === target152.playId)?.controller
           ?? (attacker.controller === 1 ? 2 : 1));
      return buildIndirectDamage(sourceCardId, attacker.controller, defender152,
        Unit.FromInterface(attacker).CurrentPower(true), continuation, attacker.playId, { drawIfBaseDamaged: true });
    }
    case "SHD_064": // Survivors' Gauntlet — "On Attack: You may attach an upgrade on a unit to
                    // another eligible unit controlled by the same player." (Same as When Played.)
      return buildMoveUpgradeSameController("SHD_064", attacker.controller, continuation) ?? continuation;
    case "SHD_150": { // Koska Reeves — "On Attack: If this unit is upgraded, you may deal 2 damage
                      // to a ground unit." Either side; the condition is checked now, not later.
      if (attacker.upgrades.length === 0) return continuation;
      const ground150 = AllGroundUnits();
      if (ground150.length === 0) return continuation;
      return optionalTarget("SHD_150", attacker.controller, ground150.map(u => u.playId),
        "Deal 2 damage to a ground unit?", { yesLabel: "Deal 2", continuation });
    }
    case "ASH_035": { // Tatooine Repulsor Train — "On Attack: Deal 2 damage to a ground unit for
                      // each friendly exhausted unit." Mandatory, one ground unit either side (the
                      // Train included). The Train is still ready while its On Attack resolves, but
                      // an attacking unit is an exhausted one, so it counts itself.
      const exhausted035 = GetUnitsForPlayer(attacker.controller)
        .filter(u => !u.ready || u.playId === attacker.playId).length;
      const ground035 = AllGroundUnits();
      if (ground035.length === 0) return continuation;
      return {
        type: "ability-target",
        cardId: "ASH_035",
        player: attacker.controller,
        fromPlayIds: ground035.map(u => u.playId),
        amount: 2 * exhausted035,
        helperText: `Deal ${2 * exhausted035} damage to a ground unit.`,
        continuation,
      } satisfies AbilityTargetPending;
    }
    case "JTL_037": { // Banshee — "On Attack: You may deal damage to a unit equal to the amount of
                      // damage on this unit." Snapshotted now, before combat adds to it. Any unit,
                      // Banshee included.
      const amount037 = attacker.damage;
      if (amount037 <= 0) return continuation;
      return {
        type: "ability-option",
        cardId: "JTL_037",
        player: attacker.controller,
        helperText: `Deal ${amount037} damage to a unit?`,
        yesLabel: `Deal ${amount037}`,
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "JTL_037",
          player: attacker.controller,
          fromPlayIds: AllUnits().map(u => u.playId),
          amount: amount037,
          continuation,
        } satisfies AbilityTargetPending,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "SHD_139": { // Krrsantan — "On Attack: Choose a ground unit. You may deal 1 damage to it
                      // for each damage on this unit." The amount is snapshotted onto the pending
                      // so the combat damage he takes moments later can't inflate it.
      const amount139 = attacker.damage;
      if (amount139 <= 0) return continuation; // nothing to deal — no prompt
      const ground139 = AllGroundUnits();
      if (ground139.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "SHD_139",
        player: attacker.controller,
        helperText: `Deal ${amount139} damage to a ground unit?`,
        yesLabel: `Deal ${amount139}`,
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "SHD_139",
          player: attacker.controller,
          fromPlayIds: ground139.map(u => u.playId),
          amount: amount139,
          continuation,
        } satisfies AbilityTargetPending,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "SHD_091": { // Jabba's Rancor — "On Attack: Deal 3 damage to another friendly ground unit
                      // and 3 damage to an enemy ground unit." (Same effect as its When Played.)
      return jabbasRancorDamage(attacker.controller, attacker.playId, continuation) ?? continuation;
    }
    case "LAW_101": { // Lawbringer — "On Attack: Choose an aspect. Give each enemy unit with that
                      // aspect –2/–2 for this phase." (Same effect as its When Played.)
      return {
        type: "ability-target",
        cardId: "LAW_101",
        player: attacker.controller,
        fromPlayIds: [],
        fromChoices: LAWBRINGER_ASPECTS,
        continuation,
      };
    }
    case "SEC_015": { // C-3PO (deployed) — "On Attack: If you control another exhausted unit, you
                      // may exhaust a unit." Condition: an exhausted unit other than the attacker.
      const hasOtherExhausted015 = GetUnitsForPlayer(attacker.controller)
        .some(u => u.playId !== attacker.playId && !u.ready);
      if (!hasOtherExhausted015) return continuation;
      const allUnits015 = AllUnits();
      if (allUnits015.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "SEC_015",
        player: attacker.controller,
        helperText: "Exhaust a unit?",
        yesLabel: "Exhaust",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "SEC_015",
          player: attacker.controller,
          fromPlayIds: allUnits015.map(u => u.playId),
          continuation,
        },
        continuation,
      };
    }
    case "HMW_010": { // Tarfful (deployed) — "On Attack: You may pay [1 resource]. If you do,
                      // create a Beast token." optionalPayResource returns null when the resource
                      // cannot be paid, so an unaffordable offer is never shown.
      return optionalPayResource("HMW_010", attacker.controller,
        "Pay 1 resource to create a Beast token?", { continuation }) ?? continuation;
    }
    case "HMW_108": { // The First Legion — "Name a trait. Enemy cards, including those not in play,
                      // lose that trait for this phase." Mandatory; the card prints no "may".
                      //
                      // The pool is every trait in the card data, NOT the traits the opponent
                      // happens to hold: narrowing it would tell the attacker what is in their
                      // deck and hand. Naming a trait nobody has is legal and does nothing.
      return {
        type: "ability-target",
        cardId: "HMW_108",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Name a trait. Enemy cards, including those not in play, lose it this phase.",
        fromPlayIds: [],            // not a target pool — the UI reads fromChoices
        fromChoices: AllCardTraits(),
        continuation,
      } satisfies AbilityTargetPending;
    }
    case "IC27_179": { // Morgan Elsbeth (Tales Based on Truths) — "Reveal the top card of your deck. If it costs
                       // 6 or more, draw it. Otherwise, discard it." Mandatory; an empty deck does nothing.
      const game179 = GetGame();
      if (!game179) return continuation;
      const deck179 = GetPlayer(game179.currentGameState, attacker.controller).deck;
      const top179 = deck179[deck179.length - 1];
      if (!top179) return continuation;
      if ((CardCost(top179.cardId) ?? 0) >= 6) {
        DrawCardForPlayer(game179.currentGameState, game179.gameLog, attacker.controller);
        game179.gameLog.push(`${CardTitle("IC27_179")}: revealed ${CardTitle(top179.cardId)} (cost ${CardCost(top179.cardId)}) and drew it.`);
      } else {
        DiscardFromTopOfDeck(game179.currentGameState, attacker.controller, 1, game179.gameLog, "IC27_179");
      }
      return continuation;
    }
    case "JTL_219": // Rafa Martez — the On Attack half of "When Played/On Attack: Deal 1 damage to a friendly unit
                    // and ready a resource."
      return mandatoryTarget("JTL_219_OA", attacker.controller, GetUnitsForPlayer(attacker.controller).map(u => u.playId), continuation);
    case "HMW_244": // Separatist Harbinger — the On Attack half of "When Played/On Attack": the opponent
                    // chooses a unit or base they control; you may deal 2 damage to it.
      return buildHarbingerPick(attacker.controller, continuation);
    case "HMW_063": { // Rho Medical Shuttle — the On Attack half of "When Played/On Attack: You may
                      // heal 1 damage from another unit or base."
      const targets063 = [
        ...AllUnits().filter(x => x.playId !== attacker.playId).map(x => x.playId),
        "player1.base",
        "player2.base",
      ];
      return optionalTarget("HMW_063_OA", attacker.controller, targets063,
        "Heal 1 damage from another unit or base?", { yesLabel: "Heal", continuation });
    }
    case "JTL_090": // Executor — "On Attack: Create 3 TIE Fighter tokens."
      for (let i = 0; i < 3; i++) CreateTieFighter(GetGame()!.currentGameState, attacker.controller, GetGame()!.gameLog, "JTL_090");
      return continuation;
    case "JTL_098": // Snap Wexley — "On Attack: The next Resistance card you play this phase costs 1 less."
      GetGame()!.currentGameState.currentEffects.push({ cardId: "JTL_098_next_resistance", duration: "Phase", affectedPlayer: attacker.controller });
      return continuation;
    case "IC27_132": // reprint of JTL_168
    case "JTL_168": { // Insurgent Saboteurs — "On Attack: You may defeat an upgrade."
      const upgrades168 = DefeatableUpgradePlayIds(attacker.controller);
      if (upgrades168.length === 0) return continuation;
      return optionalTarget("JTL_168", attacker.controller, upgrades168, "Defeat an upgrade?", { yesLabel: "Defeat", continuation });
    }
    case "JTL_187": // Bossk (Hunt By Instinct) — resolved in applyAutoOnAttackEffects (it can defeat the defender).
      return continuation;
    case "LOF_008": { // Obi-Wan Kenobi (deployed) — "On Attack: You may give an Experience token to another unit
                      // without an Experience token on it."
      const bare008 = AllUnits().filter(u => u.playId !== attacker.playId && !u.upgrades.some(x => x.cardId === "SOR_T01"));
      if (bare008.length === 0) return continuation;
      return optionalTarget("LOF_008_OA", attacker.controller, bare008.map(u => u.playId), "Give an Experience token to another unit without one?", { yesLabel: "Give XP", continuation });
    }
    case "LOF_010": // Third Sister (deployed) — "On Attack: The next unit you play this phase gains Hidden."
      GetGame()!.currentGameState.currentEffects.push({ cardId: "LOF_010_armed", duration: "Phase", affectedPlayer: attacker.controller });
      return continuation;
    case "TWI_003": { // Obi-Wan Kenobi (deployed) — "On Attack: Heal 1 damage from a unit. If you do,
                      // deal 1 damage to a different unit." Only a damaged unit can be healed.
      const damaged003 = AllUnits().filter(u => u.damage > 0);
      if (damaged003.length === 0) return continuation;
      return mandatoryTarget("TWI_003_OA", attacker.controller, damaged003.map(u => u.playId), continuation);
    }
    case "HMW_182": { // Arena Nexu — "On Attack: You may deal 3 damage to a friendly Creature unit (including this one) and
                      // ready this unit. Use this ability only once each round."
      const g182 = GetGame()!.currentGameState;
      if (g182.currentEffects.some(e => e.cardId === "HMW_182_used" && e.targetPlayId === attacker.playId)) return continuation;
      const creatures182 = GetUnitsForPlayer(attacker.controller).filter(u => TraitContains(u.cardId, "Creature", attacker.controller, u.playId));
      if (creatures182.length === 0) return continuation;
      return optionalTarget("HMW_182", attacker.controller, creatures182.map(u => u.playId), "Deal 3 damage to a friendly Creature to ready this unit?", { yesLabel: "Deal 3", sourcePlayId: attacker.playId, continuation });
    }
    case "HMW_185": { // Ty Yorrick — "On Attack: You may deal 1 damage to a Creature unit."
      const creatures185 = AllUnits().filter(u => TraitContains(u.cardId, "Creature", u.controller, u.playId));
      if (creatures185.length === 0) return continuation;
      return optionalTarget("HMW_185", attacker.controller, creatures185.map(u => u.playId), "Deal 1 damage to a Creature unit?", { yesLabel: "Deal 1", continuation });
    }
    case "SEC_031": // Nute Gunray — the same offer as his When Played.
      return NuteGunrayOffer(attacker.controller, attacker.playId, continuation) ?? continuation;
    case "SEC_225": { // Synara San (Harboring a Secret) — "On Attack: For each friendly unit, ready a friendly resource."
      const g225 = GetGame()!;
      const p225 = attacker.controller === 1 ? g225.currentGameState.player1 : g225.currentGameState.player2;
      let toReady225 = p225.groundArena.length + p225.spaceArena.length;
      for (const r of p225.resources) {
        if (toReady225 <= 0) break;
        if (!r.ready) { r.ready = true; toReady225--; }
      }
      g225.gameLog.push(`${CardTitle("SEC_225")}: readied resources for each friendly unit.`);
      return continuation;
    }
    case "LAW_086": { // The Stranger — "While attacking, you may have the defending unit deal combat damage before this unit."
      if (continuation.target.type !== "unit") return continuation;
      return { type: "ability-option", cardId: "LAW_086", player: attacker.controller, sourcePlayId: attacker.playId,
        helperText: "Have the defending unit deal its combat damage first?", yesLabel: "Defender first", noLabel: "Normal", continuation } as PendingResolution;
    }
    case "TWI_035": { // Morgan Elsbeth — "On Attack: You may defeat another friendly unit. If you do,
                      // draw a card."
      const others035 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId);
      if (others035.length === 0) return continuation;
      return optionalTarget("TWI_035", attacker.controller, others035.map(u => u.playId), "Defeat another friendly unit to draw a card?", { yesLabel: "Defeat", continuation });
    }
    case "TWI_038": { // Providence Destroyer — "On Attack: Give an enemy space unit –2/–2 for this phase."
      const enemies038 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(u => UnitArenaOf(GetGame()!.currentGameState, u.playId) === "Space");
      if (enemies038.length === 0) return continuation;
      return mandatoryTarget("TWI_038", attacker.controller, enemies038.map(u => u.playId), continuation);
    }
    case "TWI_046": // Captain Typho — "On Attack: Give a unit Sentinel for this phase."
      return mandatoryTarget("TWI_046", attacker.controller, AllUnits().map(u => u.playId), continuation);
    case "TWI_066": // Multi-Troop Transport — "On Attack: Create a Battle Droid token."
      CreateBattleDroid(GetGame()!.currentGameState, attacker.controller, GetGame()!.gameLog, "TWI_066");
      return continuation;
    case "TWI_134": { // Asajj Ventress (Count Dooku's Assassin) — "On Attack: If you've attacked with
                      // another Separatist unit this phase, this unit gets +3/+0 for this phase."
      const ledger134 = GetGame()!.currentGameState.roundState.unitsAttackedThisPhase;
      if (ledger134.some(a => a.fromPlayer === attacker.controller && a.playId !== attacker.playId
        && TraitContains(a.cardId, "Separatist", attacker.controller))) {
        GivePowerMod("TWI_134", attacker, 3, "Phase", GetGame()!.gameLog);
      }
      return continuation;
    }
    case "TWI_150": // Saw Gerrera (Resistance is Not Terrorism) — resolved in applyAutoOnAttackEffects,
                    // which sweeps the units it kills before combat.
      return continuation;
    case "TWI_183": { // Rush Clovis — "On Attack: If the defending player controls no ready resources,
                      // create a Battle Droid token."
      const defending183: PlayerId = continuation.target.type === "base" ? continuation.target.player : GetOtherPlayer(attacker.controller);
      if (!GetPlayer(GetGame()!.currentGameState, defending183).resources.some(r => r.ready)) {
        CreateBattleDroid(GetGame()!.currentGameState, attacker.controller, GetGame()!.gameLog, "TWI_183");
      }
      return continuation;
    }
    case "TWI_198": // Enfys Nest (Champion of Justice) — "On Attack: You may return an enemy non-leader
                    // unit with less power than this unit to its owner's hand."
      return EnfysNest198Offer(attacker.controller, attacker.playId, continuation) ?? continuation;
    case "SHD_045": { // Rose Tico — "On Attack: You may defeat a Shield token on a friendly unit. If you
                      // do, give 2 Experience tokens to that unit."
      const shielded045 = GetUnitsForPlayer(attacker.controller).filter(u => u.upgrades.some(x => x.cardId === "SOR_T02"));
      if (shielded045.length === 0) return continuation;
      return optionalTarget("SHD_045", attacker.controller, shielded045.map(u => u.playId),
        "Defeat a Shield on a friendly unit to give it 2 Experience tokens?", { yesLabel: "Swap", continuation });
    }
    case "SHD_048": { // Gentle Giant — "On Attack: You may heal damage from another unit equal to the
                      // damage on this unit." Any other damaged unit, either side.
      if (attacker.damage <= 0) return continuation;
      const damaged048 = AllUnits().filter(u => u.playId !== attacker.playId && u.damage > 0);
      if (damaged048.length === 0) return continuation;
      return optionalTarget("SHD_048", attacker.controller, damaged048.map(u => u.playId),
        `Heal ${attacker.damage} damage from another unit?`, { yesLabel: "Heal", sourcePlayId: attacker.playId, continuation });
    }
    case "SHD_090": { // Maul (Shadow Collective Visionary) — "On Attack: You may choose another friendly
                      // Underworld unit. If you do, all combat damage that would be dealt to this unit
                      // during this attack is dealt to the chosen unit instead."
      const others090 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId && TraitContains(u.cardId, "Underworld", attacker.controller, u.playId));
      if (others090.length === 0) return continuation;
      return optionalTarget("SHD_090", attacker.controller, others090.map(u => u.playId),
        "Choose another friendly Underworld unit to take Maul's combat damage?", { yesLabel: "Choose", sourcePlayId: attacker.playId, continuation });
    }
    case "SHD_097": { // Freetown Backup — "On Attack: Give another friendly unit +2/+2 for this phase."
      const others097 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId);
      if (others097.length === 0) return continuation;
      return mandatoryTarget("SHD_097", attacker.controller, others097.map(u => u.playId), continuation);
    }
    case "SHD_103": { // General Rieekan — "On Attack: Choose a friendly unit. If it has Sentinel, give an
                      // Experience token to it. Otherwise, it gains Sentinel for this phase."
      return mandatoryTarget("SHD_103", attacker.controller, GetUnitsForPlayer(attacker.controller).map(u => u.playId), continuation);
    }
    case "SHD_118": { // Kihraxz Heavy Fighter — "On Attack: You may exhaust another friendly unit. If you
                      // do, this unit gets +3/+0 for this attack." Only a ready unit can be exhausted.
      const others118 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId && u.ready);
      if (others118.length === 0) return continuation;
      return optionalTarget("SHD_118", attacker.controller, others118.map(u => u.playId),
        "Exhaust another friendly unit for +3/+0 this attack?", { yesLabel: "Exhaust", sourcePlayId: attacker.playId, continuation });
    }
    case "SHD_151": { // Valiant Assault Ship — "On Attack: If the defending player controls more resources
                      // than you, this unit gets +2/+0 for this attack."
      const defending151: PlayerId = continuation.target.type === "base" ? continuation.target.player : GetOtherPlayer(attacker.controller);
      const gs151 = GetGame()!.currentGameState;
      if (GetPlayer(gs151, defending151).resources.length > GetPlayer(gs151, attacker.controller).resources.length) {
        GivePowerMod("SHD_151", attacker, 2, "ForAttack", GetGame()!.gameLog);
      }
      return continuation;
    }
    case "SHD_171": // Covetous Rivals — "On Attack: You may deal 2 damage to a unit with a Bounty."
      return CovetousRivalsOffer(attacker.controller, continuation) ?? continuation;
    case "SHD_191": // Xanadu Blood — "On Attack: You may return another friendly non-leader Underworld
                    // unit to its owner's hand. If you do, exhaust an enemy unit or resource."
      return XanaduBloodOffer(attacker.controller, attacker.playId, continuation) ?? continuation;
    case "SHD_201": { // Principled Outlaw — "On Attack: You may exhaust a ground unit."
      const ground201 = AllGroundUnits();
      if (ground201.length === 0) return continuation;
      return optionalTarget("SHD_201", attacker.controller, ground201.map(u => u.playId),
        "Exhaust a ground unit?", { yesLabel: "Exhaust", continuation });
    }
    case "SHD_203": { // Zorii Bliss — "On Attack: Draw a card. At the start of the regroup phase,
                      // discard a card from your hand." The discard is a Round marker the regroup
                      // start consumes (resolveStartOfRegroup).
      const gs203 = GetGame()!.currentGameState;
      DrawCardForPlayer(gs203, GetGame()!.gameLog, attacker.controller);
      gs203.currentEffects.push({ cardId: "SHD_203_discard", duration: "Round", affectedPlayer: attacker.controller });
      return continuation;
    }
    case "SHD_216": { // Chain Code Collector — "On Attack: If the defender has a Bounty, it gets –4/–0
                      // for this attack."
      if (continuation.target.type !== "unit") return continuation;
      const defender216 = GetUnitByPlayId(GetGame()!.currentGameState, continuation.target.playId);
      if (defender216 && CountBounties(defender216.cardId, defender216.playId, defender216.controller) > 0) {
        GivePowerMod("SHD_216", defender216, -4, "ForAttack", GetGame()!.gameLog);
      }
      return continuation;
    }
    case "SHD_220": // Fennec Shand (Loyal Sharpshooter) — the damage is dealt in applyAutoOnAttackEffects,
                    // which handles a defender it defeats before combat.
      return continuation;
    case "SOR_185": // Chimaera (Flagship of the Seventh Fleet) — "On Attack: Name a card. An opponent
                    // reveals their hand and discards a card with that name from it."
      return {
        type: "ability-target",
        cardId: "SOR_185",
        sourcePlayId: attacker.playId,
        player: attacker.controller,
        helperText: "Name a card. Your opponent discards a card with that name.",
        fromPlayIds: [],
        fromChoices: AllCardTitles(),
        continuation,
      };
    case "SHD_041": { // Kuiil — "On Attack: Discard a card from your deck. If it shares an aspect with
                      // your base, return it to your hand." Automatic; an empty deck does nothing.
      const gs041 = GetGame()!.currentGameState;
      const log041 = GetGame()!.gameLog;
      const [discarded041] = DiscardFromTopOfDeck(gs041, attacker.controller, 1, log041, "SHD_041");
      if (!discarded041) return continuation;
      const baseAspects041 = CardAspects(GetPlayer(gs041, attacker.controller).base.cardId);
      if (CardAspects(discarded041).some(a => baseAspects041.includes(a))) {
        const pile041 = GetPlayer(gs041, attacker.controller).discard;
        const idx041 = pile041.findIndex(c => c.cardId === discarded041); // the discard pile's newest card is at index 0
        if (idx041 !== -1) {
          pile041.splice(idx041, 1);
          GetPlayer(gs041, attacker.controller).hand.push({ cardId: discarded041 });
          log041.push(`${CardTitle("SHD_041")}: ${CardTitle(discarded041)} shares an aspect with the base — returned to hand.`);
        }
      }
      return continuation;
    }
    case "SHD_032": { // Lom Pyke — "On Attack: You may give a Shield token to an enemy unit. If you do,
                      // give a Shield token to a friendly unit." Step 1 here; step 2 in the handler.
      const enemies032 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller));
      if (enemies032.length === 0) return continuation;
      return optionalTarget("SHD_032", attacker.controller, enemies032.map(u => u.playId),
        "Give a Shield token to an enemy unit (then one to a friendly unit)?", { yesLabel: "Give Shields", continuation });
    }
    case "SOR_160": // Wolffe — "On Attack: Bases can't be healed for this phase." Automatic.
      PreventBaseHealingThisPhase(GetGame()!.currentGameState, attacker.controller, GetGame()!.gameLog);
      return continuation;
    case "SOR_156": { // Benthic 'Two Tubes' — "On Attack: Another friendly [Aggression] unit gains Raid 2
                      // for this phase." Mandatory; the raid dictionary reads the SOR_156 effect.
      const others156 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId && CardAspects(u.cardId).includes("Aggression"));
      if (others156.length === 0) return continuation;
      return mandatoryTarget("SOR_156", attacker.controller, others156.map(u => u.playId), continuation);
    }
    case "SEC_014": { // Sly Moore (deployed) — "On Attack: You may deal 2 damage to an exhausted unit."
                      // Either side. She is still ready while her On Attack resolves.
      const exhausted014 = AllUnits().filter(u => !u.ready);
      if (exhausted014.length === 0) return continuation;
      return optionalTarget("SEC_014_OA", attacker.controller, exhausted014.map(u => u.playId),
        "Deal 2 damage to an exhausted unit?", { yesLabel: "Deal 2", continuation });
    }
    case "LOF_006": { // Supreme Leader Snoke (deployed) — "On Attack: Give an Experience token to the
                      // unit with the most power among friendly Villainy units." Mandatory; a tie asks.
      const top006 = MostPowerfulFriendlyVillainyUnits(attacker.controller);
      if (top006.length === 0) return continuation;
      if (top006.length === 1) {
        GiveExperienceTokens(GetGame()!.currentGameState, top006[0], 1, GetGame()!.gameLog, attacker.controller, "LOF_006");
        return continuation;
      }
      return mandatoryTarget("LOF_006", attacker.controller, top006.map(u => u.playId), continuation);
    }
    case "JTL_016": { // Admiral Ackbar (deployed) — "On Attack: You may exhaust a unit. If you do, its
                      // controller creates an X-Wing token." Any unit, leaders included.
      const units016 = AllUnits();
      if (units016.length === 0) return continuation;
      return optionalTarget("JTL_016_OA", attacker.controller, units016.map(u => u.playId),
        "Exhaust a unit? Its controller creates an X-Wing token.", { yesLabel: "Exhaust", continuation });
    }
    case "JTL_007": { // Admiral Holdo (deployed) — "On Attack: You may give ANOTHER Resistance unit or
                      // a unit with a Resistance upgrade on it +2/+2 for this phase." Either side.
      const eligible007 = AllUnits().filter(u => u.playId !== attacker.playId && IsResistanceOrResistanceUpgraded(u));
      if (eligible007.length === 0) return continuation;
      return optionalTarget("JTL_007_OA", attacker.controller, eligible007.map(u => u.playId),
        "Give another Resistance unit +2/+2 for this phase?", { yesLabel: "Give +2/+2", continuation });
    }
    case "IC27_014": { // Dryden Vos — "You may deal 1 damage to a friendly unit. If it survives, give an
                       // Experience token to it." Any friendly unit, himself included.
      const friendly014 = GetUnitsForPlayer(attacker.controller);
      return optionalTarget("IC27_014", attacker.controller, friendly014.map(u => u.playId),
        "Deal 1 damage to a friendly unit (it gets an Experience token if it survives)?", { yesLabel: "Deal 1", continuation });
    }
    case "IC27_031": { // BB-8 — mandatory. Only a damaged friendly unit can be healed; the enemy
                       // damage is offered by the heal's handler, since it needs the heal to happen.
      const damaged031 = GetUnitsForPlayer(attacker.controller).filter(u => u.damage > 0);
      if (damaged031.length === 0) return continuation;
      return mandatoryTarget("IC27_031", attacker.controller, damaged031.map(u => u.playId), continuation);
    }
    case "IC27_035": { // Yoda — "On Attack: You may choose an enemy unit. Prevent all combat damage
                       // that would be dealt to and dealt by that unit for this phase."
      const enemies035 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller));
      if (enemies035.length === 0) return continuation;
      return optionalTarget("IC27_035", attacker.controller, enemies035.map(u => u.playId),
        "Prevent all combat damage to and from an enemy unit for this phase?", { yesLabel: "Choose a unit", continuation });
    }
    case "IC27_040": { // Rose Tico — "On Attack: You may give a Shield token to another Resistance unit."
      const resistance040 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId
        && TraitContains(u.cardId, "Resistance", attacker.controller, u.playId));
      if (resistance040.length === 0) return continuation;
      return optionalTarget("IC27_040", attacker.controller, resistance040.map(u => u.playId),
        "Give a Shield token to another Resistance unit?", { yesLabel: "Give Shield", continuation });
    }
    case "IC27_062": { // Admiral Motti — automatic: an Experience token for each other friendly Imperial unit.
      const game062 = GetGame();
      if (!game062) return continuation;
      for (const u of GetUnitsForPlayer(attacker.controller)) {
        if (u.playId === attacker.playId || !TraitContains(u.cardId, "Imperial", attacker.controller, u.playId)) continue;
        GiveExperienceTokens(game062.currentGameState, u, 1, game062.gameLog, attacker.controller);
      }
      return continuation;
    }
    case "IC27_102": { // Third Sister — "Deal 1 damage to a friendly ground unit and 1 damage to an enemy
                       // ground unit." Two independent halves, both mandatory; the friendly half may be
                       // herself, and neither half waits on the other having a target.
      const gs102 = GetGame()?.currentGameState;
      if (!gs102) return continuation;
      const ground102 = (u: { playId: string }) => UnitArenaOf(gs102, u.playId) === "Ground";
      const enemies102 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(ground102);
      const enemyHalf102 = enemies102.length === 0 ? continuation
        : mandatoryUnitTarget("IC27_102", attacker.controller, enemies102.map(u => u.playId), continuation);
      const friendly102 = GetUnitsForPlayer(attacker.controller).filter(ground102);
      if (friendly102.length === 0) return enemyHalf102;
      return mandatoryTarget("IC27_102", attacker.controller, friendly102.map(u => u.playId), enemyHalf102);
    }
    case "IC27_104": { // The Inquisitor's TIE — "Each player with 4 or more cards in their hand discards a
                       // card from their hand." Both hands are read up front: one player's discard
                       // cannot change the other's eligibility. The attacker's controller goes first.
      const game104 = GetGame();
      if (!game104) return continuation;
      const opp104 = GetOtherPlayer(attacker.controller);
      const oppDiscard104: DiscardFromHandPending | null = GetHand(opp104).length >= 4
        ? { type: "discard-from-hand", targetPlayer: opp104, count: 1, continuation } : null;
      if (GetHand(attacker.controller).length >= 4) {
        return { type: "discard-from-hand", targetPlayer: attacker.controller, count: 1,
          continuation: oppDiscard104 ?? continuation } satisfies DiscardFromHandPending;
      }
      return oppDiscard104 ?? continuation;
    }
    case "IC27_159": // Princess Leia — When Played/On Attack: exhaust up to 2 same-arena units, combined cost ≤4
      return leiaCalculatedDistractionPick(attacker.controller, continuation);
    case "IC27_138": // Banshee — "You may search the top 5 cards for a non-unit card, reveal it, and put it on
                     // top of your deck." A scry that picks at most one card: it goes on top, the rest
                     // to the bottom in random order. Nothing eligible means no search to make.
      return searchDeck("IC27_138", attacker.controller, 5, "scry", {
        filter: { notType: "Unit" }, maxChoices: 1, continuation,
      }) ?? continuation;
    case "IC27_157": { // The Mandalorian — "On Attack: If the defending unit is exhausted, it gets –4/–0
                       // for this attack." A base has no defending unit.
      if (continuation.target.type !== "unit") return continuation;
      const game157 = GetGame();
      const def157 = AllUnits().find(u => u.playId === (continuation.target as { playId: string }).playId);
      if (game157 && def157 && !def157.ready) {
        GivePowerMod("IC27_157", def157, -4, "ForAttack", game157.gameLog);
        game157.gameLog.push(`${CardTitle("IC27_157")}: ${CardTitle(def157.cardId)} gets –4/–0 for this attack.`);
      }
      return continuation;
    }
    case "HMW_261": { // Ben Kenobi — "On Attack: You may heal 3 damage from another unit."
      const others261 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others261.length === 0) return continuation;
      return optionalTarget("HMW_261_OA", attacker.controller, others261.map(u => u.playId),
        "Heal 3 damage from another unit?", { yesLabel: "Heal 3", continuation });
    }
    case "HMW_248": { // Defoliator Tank — "If the defending unit isn't a Droid or Vehicle, you may pay 2
                      // resources. If you do, give 2 Weakness tokens to it." A base has no defender.
      if (continuation.target.type !== "unit") return continuation;
      const defender248 = AllUnits().find(u => u.playId === (continuation.target as { playId: string }).playId);
      if (!defender248 || TraitContains(defender248.cardId, "Droid", defender248.controller, defender248.playId)
        || TraitContains(defender248.cardId, "Vehicle", defender248.controller, defender248.playId)) return continuation;
      const gs248 = GetGame()?.currentGameState;
      if (!gs248) return continuation;
      const p248 = GetPlayer(gs248, attacker.controller);
      if (p248.resources.filter(r => r.ready).length + UsableCreditTokens(gs248, attacker.controller) < 2) return continuation;
      return { type: "ability-option", cardId: "HMW_248", player: attacker.controller, sourcePlayId: defender248.playId,
        helperText: `Pay 2 resources to give ${CardTitle(defender248.cardId)} 2 Weakness tokens?`, yesLabel: "Pay 2", noLabel: "Skip",
        onYes: null, continuation } satisfies AbilityOptionPending;
    }
    case "HMW_057": // Boss Lyonie — "On Attack: You may choose a token upgrade attached to another unit…"
      return BossLyonieOffer(attacker.controller, attacker.playId, continuation) ?? continuation;
    case "HMW_077": // Boss Nass — "On Attack: You may defeat a Shield token on a friendly Gungan unit."
      return BossNassOffer(attacker.controller, continuation) ?? continuation;
    case "HMW_065": { // Clone of the Zillo Beast — "On Attack: You may give a Weakness token to a
                      // unit." Any unit, either side, itself included.
      const units065 = AllUnits();
      if (units065.length === 0) return continuation;
      return optionalTarget(
        "HMW_065_OA",
        attacker.controller,
        units065.map(u => u.playId),
        "Give a Weakness token to a unit?",
        { yesLabel: "Give", continuation },
      );
    }
    case "HMW_003": { // Doctor Hemlock (deployed) — "On Attack: You may give a Weakness token to a
                      // unit." No "without a token" restriction here, unlike the leader side.
      const units003 = AllUnits();
      if (units003.length === 0) return continuation;
      return optionalTarget(
        "HMW_003_OA",
        attacker.controller,
        units003.map(u => u.playId),
        "Give a Weakness token to a unit?",
        { yesLabel: "Give", continuation },
      );
    }
    case "HMW_015": { // Bossk (deployed) — "On Attack: You may deal 2 damage to a unit with a token
                      // upgrade on it." Either side's units, Bossk himself included.
      const tokened015 = UnitsWithTokenUpgrade(AllUnits());
      if (tokened015.length === 0) return continuation;
      return optionalTarget(
        "HMW_015_OA",
        attacker.controller,
        tokened015.map(u => u.playId),
        "Deal 2 damage to a unit with a token upgrade on it?",
        { yesLabel: "Deal 2 damage", continuation },
      );
    }
    case "HMW_012": { // Poggle the Lesser (deployed) — "On Attack: You may ready a friendly Creature
                      // unit and deal 1 damage to it." Ready or exhausted, any friendly Creature;
                      // with none there is nothing to offer.
      const creatures012 = FriendlyUnitsWithTrait(attacker.controller, "Creature");
      if (creatures012.length === 0) return continuation;
      return optionalTarget(
        "HMW_012_OA",
        attacker.controller,
        creatures012.map(u => u.playId),
        "Ready a friendly Creature unit and deal 1 damage to it?",
        { yesLabel: "Ready", continuation },
      );
    }
    case "TWI_015": { // General Grievous (deployed) — "On Attack: You may give a Droid unit +1/+0
                      // and Sentinel for this phase." Any Droid unit, either side; Grievous is
                      // Separatist/Official, so he is never among his own targets.
      const droids015 = AllUnits().filter(u => TraitContains(u.cardId, "Droid", u.controller, u.playId));
      if (droids015.length === 0) return continuation;
      return optionalTarget(
        "TWI_015_OA",
        attacker.controller,
        droids015.map(u => u.playId),
        "Give a Droid unit +1/+0 and Sentinel for this phase?",
        { yesLabel: "Give", continuation },
      );
    }
    case "TWI_203": { // Chancellor Palpatine (Wartime Chancellor) — "On Attack: If a unit left play
                      // this phase, create a Clone Trooper token." "A unit" is either side's, the
                      // same reading TWI_004 Yoda uses for the identical wording.
      const game203 = GetGame();
      if (!game203) return continuation;
      if (game203.currentGameState.roundState.cardsLeftPlayThisPhase.length === 0) {
        game203.gameLog.push(`${CardTitle("TWI_203")}: no unit left play this phase — nothing happens.`);
        return continuation;
      }
      CreateCloneTrooper(game203.currentGameState, attacker.controller, game203.gameLog, "TWI_203");
      return continuation;
    }
    case "JTL_117": { // General Draven — the On Attack half of "When Played/On Attack: Create an X-Wing token."
      const game117 = GetGame();
      if (game117) CreateXWing(game117.currentGameState, attacker.controller, game117.gameLog, "JTL_117");
      return continuation;
    }
    case "IC27_064": // reprint of JTL_088
    case "JTL_088": // Captain Phasma — the On Attack half; When Played calls the same builder.
      return buildPhasmaOnMyCommandOffer(attacker.controller, attacker.playId, continuation);
    case "HMW_047": { // Eravana — "On Attack: Create a Beast token and ready it."
      const game047 = GetGame();
      if (!game047) return continuation;
      const beast047 = CreateBeast(game047.currentGameState, attacker.controller, game047.gameLog, "HMW_047");
      ReadyUnit(game047.currentGameState, beast047);
      return continuation;
    }
    case "TWI_002": { // Nute Gunray (deployed) — "On Attack: Create a Battle Droid token."
      const game002 = GetGame();
      if (game002) CreateBattleDroid(game002.currentGameState, attacker.controller, game002.gameLog, "TWI_002");
      return continuation;
    }
    case "TWI_014": { // Asajj Ventress (deployed) — "On Attack: If you played an event this phase,
                      // this unit gets +1/+0 for this attack and deals combat damage before the
                      // defender." (first strike)
      const game014 = GetGame();
      if (game014 && CardWasPlayedThisPhase(attacker.controller, undefined, "Event")) {
        game014.currentGameState.currentEffects.push({ cardId: "TWI_014", duration: "ForAttack", affectedPlayer: attacker.controller, targetPlayId: attacker.playId });
        game014.currentGameState.currentEffects.push({ cardId: "SOR_217_first_strike", duration: "ForAttack", affectedPlayer: attacker.controller, targetPlayId: attacker.playId });
        game014.gameLog.push(`${CardTitle("TWI_014")}: +1/+0 and first strike for this attack (event played this phase).`);
      }
      return continuation;
    }
    case "TWI_006": { // Wat Tambor (deployed) — "On Attack: If a friendly unit was defeated this
                      // phase, you may give another unit +2/+2 for this phase."
      if (!UnitWasDefeatedThisPhase(attacker.controller)) return continuation;
      const others006 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others006.length === 0) return continuation;
      return optionalTarget("TWI_006", attacker.controller, others006.map(u => u.playId),
        "Give another unit +2/+2 for this phase?", { yesLabel: "Give +2/+2", continuation });
    }
    case "TWI_085": { // Kalani — "On Attack: You may choose another unit. If you have the initiative,
                      // you may choose up to 2 other units instead. Give each chosen unit +2/+2 for
                      // this phase." One pick-up-to-N; choosing nothing is the "may" decline.
      const others085 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others085.length === 0) return continuation;
      return {
        type: "ability-target",
        cardId: "TWI_085",
        player: attacker.controller,
        fromPlayIds: others085.map(u => u.playId),
        needsMultiple: true,
        maxTargets: InitiativePlayer() === attacker.controller ? 2 : 1,
        continuation,
      };
    }
    case "SOR_008": { // Hera Syndulla (deployed) — "On Attack: You may give an Experience token to
                      // another unique unit."
      const uniqueOthers008 = AllUnits()
        .filter(u => u.playId !== attacker.playId && CardIsUnique(u.cardId));
      if (uniqueOthers008.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "SOR_008",
        player: attacker.controller,
        helperText: "Give an Experience token to another unique unit?",
        yesLabel: "Give Experience",
        noLabel: "Skip",
        onYes: {
          type: "give-xp-multiple",
          cardId: "SOR_008",
          player: attacker.controller,
          maxCount: 1,
          eligiblePlayIds: uniqueOthers008.map(u => u.playId),
          continuation,
        } satisfies GiveXpMultiplePending,
        continuation,
      };
    }
    case "LAW_051": { // Beilert Valance (Target: Vader) — "On Attack: Draw a card. You may deal
                      // damage to a ground unit equal to the number of cards you've drawn this
                      // phase." The draw is MANDATORY and happens first, so it counts itself.
      DrawCardForPlayer(GetGame()!.currentGameState, GetGame()!.gameLog, attacker.controller);
      const ground051 = AllGroundUnits();
      if (ground051.length === 0) return continuation;
      const amount051 = CardsDrawnThisPhase(attacker.controller);
      if (amount051 <= 0) return continuation;
      return optionalTarget(
        "LAW_051_OA",
        attacker.controller,
        ground051.map(u => u.playId),
        `Deal ${amount051} damage to a ground unit?`,
        { yesLabel: `Deal ${amount051}`, continuation },
      );
    }
    case "LAW_048": { // Chio Fain — "On Attack: You may choose 2 players. If you do, they each draw
                      // a card." With only two players, that is simply: both players may each draw.
      return {
        type: "ability-option",
        cardId: "LAW_048",
        player: attacker.controller,
        helperText: "Both players each draw a card?",
        yesLabel: "Both draw",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "LOF_037": { // Darth Vader — "On Attack: Defeat an enemy unit with a Shield token on it."
                      // Mandatory when there is a valid target (a shielded enemy, which may be a
                      // leader unit and need not be the defender). Resolves before combat damage.
      const shieldedEnemies037 = GetUnitsForPlayer(attacker.controller === 1 ? 2 : 1)
        .filter(u => u.upgrades.some(up => up.cardId === "SOR_T02"));
      if (shieldedEnemies037.length === 0) return continuation;
      return mandatoryTarget("LOF_037_OA", attacker.controller, shieldedEnemies037.map(u => u.playId), continuation);
    }
    case "ASH_003": { // Baylan Skoll (deployed) — "On Attack: You may give a friendly unit +2/+2 and
                      // Sentinel for this phase if it's the only non-leader unit you control in its
                      // arena." Only qualifying units are offered; Baylan (a leader) never is.
      const gs003 = GetGame()?.currentGameState;
      if (!gs003) return continuation;
      const alone003 = FriendlyUnitsAloneInArena(gs003, attacker.controller, true);
      if (alone003.length === 0) return continuation;
      return optionalTarget("ASH_003_oa", attacker.controller, alone003,
        "Give the only non-leader unit in its arena +2/+2 and Sentinel for this phase?", { continuation });
    }
    case "ASH_012": { // Vane (deployed) — "On Attack: You may defeat a friendly upgrade. If you do,
                      // deal 2 damage to the defending unit or a base." Step 1 is the upgrade; the
                      // damage step is built once it's gone (the defender may have died with it).
      const gs012 = GetGame()?.currentGameState;
      if (!gs012) return continuation;
      const upgrades012 = UpgradesYouControl(gs012, attacker.controller);
      if (upgrades012.length === 0) return continuation;
      return optionalTarget("ASH_012_oa", attacker.controller, upgrades012,
        "Defeat a friendly upgrade to deal 2 damage to the defending unit or a base?",
        { yesLabel: "Defeat an upgrade", continuation });
    }
    case "ASH_009": { // Ahsoka Tano (deployed) — "On Attack: You may give a unit with less power
                      // than this unit +2/+0 for this phase."
      const weaker009 = AllUnits().filter(u =>
        Unit.FromInterface(u).CurrentPower() < attacker.CurrentPower(),
      );
      if (weaker009.length === 0) return continuation;
      return optionalTarget("ASH_009", attacker.controller, weaker009.map(u => u.playId),
        "Give a unit with less power +2/+0 for this phase?", { continuation });
    }
    case "ASH_014": { // The Mandalorian (deployed) — "On Attack: If you have the initiative, you may
                      // draw a card."
      const game014 = GetGame();
      if (!game014 || InitiativePlayer() !== attacker.controller) return continuation;
      return {
        type: "ability-option",
        cardId: "ASH_014",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Draw a card?",
        yesLabel: "Draw",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "ASH_072": { // Doctor Pershing — "On Attack: If this unit has 3 or more remaining HP, draw a card."
      const game072 = GetGame();
      if (!game072) return continuation;
      if (attacker.CurrentHP() >= 3) {
        DrawCardForPlayer(game072.currentGameState, game072.gameLog, attacker.controller);
        game072.gameLog.push(`${CardTitle("ASH_072")}: drew a card.`);
      }
      return continuation;
    }
    case "ASH_059": { // Leia Organa — "On Attack: You may deal 1 damage to this unit. If you do,
                      // heal 2 damage from your base."
      return {
        type: "ability-option",
        cardId: "ASH_059",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: `Deal 1 damage to ${CardTitle(attacker.cardId)} to heal 2 damage from your base?`,
        yesLabel: "Deal 1 damage",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "HMW_210": { // Sol — "On Attack: This unit gains Sentinel for this phase." Same shape as
                      // ASH_099 below: a Phase-duration effect keyed to the attacker's own playId.
      const game210 = GetGame();
      if (!game210) return continuation;
      game210.currentGameState.currentEffects.push({
        cardId: "HMW_210",
        duration: "Phase",
        affectedPlayer: attacker.controller,
        targetPlayId: attacker.playId,
      });
      game210.gameLog.push(`${CardTitle("HMW_210")}: gained Sentinel for this phase.`);
      return continuation;
    }
    case "ASH_099": { // Gozanti Assault Carrier — "On Attack: This unit gains Sentinel for this phase."
      const game099 = GetGame();
      if (!game099) return continuation;
      game099.currentGameState.currentEffects.push({
        cardId: "ASH_099",
        duration: "Phase",
        affectedPlayer: attacker.controller,
        targetPlayId: attacker.playId,
      });
      game099.gameLog.push(`${CardTitle("ASH_099")}: gained Sentinel for this phase.`);
      return continuation;
    }
    case "ASH_203": { // Mando's N-1 Starfighter — "On Attack: You may exhaust a friendly (non-upgrade)
                      // leader. If you do, this unit gets +2/+0 for this attack."
      const leader203 = GetLeaderForPlayer(attacker.controller);
      // "non-upgrade leader": a leader piloting a unit is an upgrade, so it can't be exhausted here.
      const leaderIsUpgrade203 = AllUnits().some(u => u.upgrades.some(up => up.cardId === leader203.cardId));
      if (!leader203.ready || leaderIsUpgrade203) return continuation;
      return {
        type: "ability-option",
        cardId: "ASH_203",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: `Exhaust ${CardTitle(leader203.cardId)} to give ${CardTitle(attacker.cardId)} +2/+0 for this attack?`,
        yesLabel: "Exhaust leader",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "ASH_209": { // Ezra Bridger — "On Attack: If this unit is upgraded, you may give a unit
                      // –3/–0 for this phase."
      if (attacker.upgrades.length === 0) return continuation;
      const allUnits209 = AllUnits();
      if (allUnits209.length === 0) return continuation;
      return optionalTarget("ASH_209", attacker.controller, allUnits209.map(u => u.playId),
        "Give a unit –3/–0 for this phase?", { continuation });
    }
    case "ASH_253": { // Yellow Aces Bomber — "On Attack: If this unit is upgraded, deal 2 damage to a base."
      if (attacker.upgrades.length === 0) return continuation;
      return {
        type: "ability-target",
        cardId: "ASH_253",
        player: attacker.controller,
        fromPlayIds: [],
        fromZones: ["Base"],
        continuation,
      };
    }
    case "ASH_179": { // Boba Fett's Rancor — On Attack: may deal 1 damage to a base for every 5
                      // damage on your base.
      const amount179 = Math.floor(GetBaseDamage(attacker.controller) / 5);
      if (amount179 <= 0) return continuation; // nothing to offer — no prompt at all
      return {
        type: "ability-option",
        cardId: "ASH_179_onAttack",
        player: attacker.controller,
        helperText: `Deal ${amount179} damage to a base?`,
        yesLabel: "Deal damage",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "ASH_179_onAttack",
          player: attacker.controller,
          fromPlayIds: [],
          fromZones: ["Base"],
          amount: amount179,
          continuation,
        },
        continuation,
      };
    }
    case "ASH_196": { // Gorian Shard's Corsair — When Played/On Attack: may deal 2 damage to a unit.
      const allUnits196 = AllUnits();
      if (allUnits196.length === 0) return continuation;
      return optionalTarget("ASH_196", attacker.controller, allUnits196.map(u => u.playId),
        "Deal 2 damage to a unit?", { yesLabel: "Deal 2", sourcePlayId: attacker.playId, continuation });
    }
    case "LOF_082": // Vaneé — When Played/On Attack: may defeat an XP token on a friendly unit, then give one to a friendly unit.
      return buildVaneeAbility(attacker.controller, continuation) ?? continuation;
    case "SEC_244": // Darth Nihilus — same ability as his When Played.
      return buildNihilusAbility(attacker.controller, attacker.playId, continuation) ?? continuation;
    case "LOF_003": { // Ahsoka Tano (deployed) — On Attack: you may give a friendly unit Sentinel for this phase.
      const friendly003 = GetUnitsForPlayer(attacker.controller);
      if (friendly003.length === 0) return continuation;
      return optionalTarget("LOF_003", attacker.controller, friendly003.map(u => u.playId),
        "Give a friendly unit Sentinel for this phase?", { continuation });
    }
    case "JTL_056": // Hondo Ohnaka — On Attack: You may take control of a non-Pilot upgrade on a unit and attach it to a different eligible unit.
      return buildTakeControlOfUpgrade(
        "JTL_056",
        attacker.controller,
        upg => !IsPilotUpgrade(upg.cardId),
        "Take control of a non-Pilot upgrade and attach it to a different eligible unit?",
        continuation,
      ) ?? continuation;
    case "SOR_067": { // Rugged Survivors — On Attack: if you control a leader unit, you may draw a card
      const leader067 = GetLeaderForPlayer(attacker.controller);
      if (!leader067.deployed) return continuation;
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        helperText: "You may draw a card.",
        yesLabel: "Draw",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "LAW_079":   // K-2SO — On Attack: You may deal 3 damage to a damaged ground unit.
    case "SHD_170": { // IG-11 — identical On Attack text.
      const damagedGround079 = AllGroundUnits().filter(u => u.damage > 0);
      if (damagedGround079.length === 0) return continuation;
      return optionalTarget(sourceCardId, attacker.controller, damagedGround079.map(u => u.playId),
        "Deal 3 damage to a damaged ground unit?", { yesLabel: "Deal 3", continuation });
    }
    case "ASH_043": { // Corona Four — On Attack: You may give a unit –2/–0 for this phase.
      const allUnits043 = AllUnits();
      if (allUnits043.length === 0) return continuation;
      return optionalTarget("ASH_043", attacker.controller, allUnits043.map(u => u.playId),
        "Give a unit –2/–0 for this phase?", { continuation });
    }
    case "ASH_056": { // Huyang — On Attack: You may give an upgraded unit –4/–0 for this phase.
      const upgraded056 = AllUnits().filter(u => u.upgrades.length > 0);
      if (upgraded056.length === 0) return continuation;
      return optionalTarget("ASH_056", attacker.controller, upgraded056.map(u => u.playId),
        "Give an upgraded unit –4/–0 for this phase?", { continuation });
    }
    // ASH_083 Summa-verminoth's "Defeat all other space units" is handled in
    // applyAutoOnAttackEffects (dispatch-listener.ts) — it needs defeatUnit(), which lives there.
    case "LAW_173": { // BT-1 — On Attack: Discard a card from your deck. If it's Aggression, you may deal 1 damage to a ground unit.
      const game173 = GetGame();
      if (!game173) return continuation;
      const deck173 = (attacker.controller === 1 ? game173.currentGameState.player1 : game173.currentGameState.player2).deck;
      if (deck173.length === 0) return continuation;
      return {
        type: "mill",
        cardId: attacker.cardId,
        player: attacker.controller,
        millingPlayer: attacker.controller, // discard from your OWN deck
        count: 1,
        continuation,
      } satisfies MillPending;
    }
    case "JTL_186": { // Mist Hunter — On Attack: If you played a Bounty Hunter or Pilot card this phase, you may draw a card.
      if (!CardWasPlayedThisPhase(attacker.controller, "Bounty Hunter")
          && !CardWasPlayedThisPhase(attacker.controller, "Pilot")) return continuation;
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        helperText: "You may draw a card.",
        yesLabel: "Draw",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "LAW_174": { // 0-0-0 — On Attack: You may put an Aggression card from your discard pile on the bottom of your deck. If you do, deal 1 damage to each enemy base.
      const game174 = GetGame();
      if (!game174) return continuation;
      const discard174 = (attacker.controller === 1 ? game174.currentGameState.player1 : game174.currentGameState.player2).discard;
      const aggression174 = discard174.filter(d => CardAspects(d.cardId).includes("Aggression"));
      if (aggression174.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        helperText: "Put an Aggression card from your discard on the bottom of your deck and deal 1 damage to each enemy base?",
        yesLabel: "Yes",
        noLabel: "Skip",
        onYes: {
          type: "return-from-discard",
          cardId: "LAW_174",
          player: attacker.controller,
          maxCount: 1,
          eligiblePlayIds: aggression174.map(d => d.playId),
          continuation,
        },
        continuation,
      };
    }
    case "LAW_238": { // Scavenging Sandcrawler — On Attack: you may put a card from your discard on the bottom of your deck; if you do, create a Credit token.
      const game238 = GetGame();
      if (!game238) return continuation;
      const gs238 = game238.currentGameState;
      const discard238 = (attacker.controller === 1 ? gs238.player1 : gs238.player2).discard;
      if (discard238.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        helperText: "Put a card from your discard pile on the bottom of your deck and create a Credit token?",
        yesLabel: "Yes",
        noLabel: "Skip",
        onYes: {
          type: "return-from-discard",
          cardId: "LAW_238",
          player: attacker.controller,
          maxCount: 1,
          eligiblePlayIds: discard238.map(d => d.playId),
          continuation,
        },
        continuation,
      };
    }
    case "SOR_056": { // Bendu — next non-Heroism non-Villainy card you play this phase costs 2 less
      const game056 = GetGame();
      if (game056) {
        game056.currentGameState.currentEffects.push({
          cardId: "SOR_056",
          duration: "Phase",
          affectedPlayer: attacker.controller,
        });
        game056.gameLog.push(`${CardTitle("SOR_056")}: the next non-Heroism, non-Villainy card you play this phase costs 2 less.`);
      }
      return continuation;
    }
    case "LAW_057": { // Benthic "Two Tubes" — "On Attack: Deal 1 damage to an enemy ground unit."
                      // Mandatory, but it simply fizzles when the opponent has no ground unit.
      const enemyGround057 = AllGroundUnits().filter(u => u.controller !== attacker.controller);
      if (enemyGround057.length === 0) return continuation;
      return mandatoryTarget("LAW_057", attacker.controller,
        enemyGround057.map(u => u.playId), continuation);
    }
    case "JTL_160": { // Supporting Eta-2 — "On Attack: You may give a ground unit +2/+0 for this
                      // phase." Any ground unit, friendly or enemy.
      const ground160 = AllGroundUnits();
      if (ground160.length === 0) return continuation;
      return optionalTarget("JTL_160", attacker.controller, ground160.map(u => u.playId),
        "Give a ground unit +2/+0 for this phase?",
        { yesLabel: "Give +2/+0", sourcePlayId: attacker.playId, continuation });
    }
    case "LOF_135": { // Scythe — "On Attack: You may give another friendly Inquisitor unit +2/+0
                      // for this phase." No arena restriction: a ground Inquisitor is fair game.
      const inquisitors135 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId
                  && TraitContains(u.cardId, "Inquisitor", u.controller, u.playId));
      if (inquisitors135.length === 0) return continuation;
      return optionalTarget("LOF_135", attacker.controller, inquisitors135.map(u => u.playId),
        "Give another friendly Inquisitor unit +2/+0 for this phase?",
        { yesLabel: "Give +2/+0", sourcePlayId: attacker.playId, continuation });
    }
    case "LOF_129": { // Acolyte of the Beyond — "On Attack/When Defeated: The Force is with you."
      const game129 = GetGame();
      if (game129) CreateForceToken(attacker.controller, game129.gameLog, "LOF_129");
      return continuation;
    }
    case "SEC_110": { // GNK Power Droid — the next unit you play this phase costs 1 resource less
      const game110 = GetGame();
      if (game110) {
        game110.currentGameState.currentEffects.push({
          cardId: "SEC_110",
          duration: "Phase",
          affectedPlayer: attacker.controller,
        });
        game110.gameLog.push(`${CardTitle("SEC_110")}: the next unit you play this phase costs 1 resource less.`);
      }
      return continuation;
    }
    case "SOR_179": { // Boba Fett — if attacking an exhausted unit that didn't enter play this round, deal 3 damage.
      if (continuation.target.type !== "unit") return continuation;
      const defPlayId179 = continuation.target.playId;
      const game179 = GetGame();
      if (!game179) return continuation;
      const gs179 = game179.currentGameState;
      const defender179 = gs179.player1.groundArena.find(u => u.playId === defPlayId179)
        ?? gs179.player2.groundArena.find(u => u.playId === defPlayId179);
      if (
        defender179 &&
        !defender179.ready &&
        !gs179.roundState.cardsEnteredPlayThisPhase.some(c => c.playId === defender179.playId)
      ) {
        DealDamageToUnit(gs179, "SOR_179", defender179.playId, 3, game179.gameLog);
      }
      return continuation;
    }
    case "SOR_119": { // Reinforcement Walker — look at top card; draw (Yes) or discard + heal 3 (No).
      const game119 = GetGame();
      if (!game119) return continuation;
      const deck119 = attacker.controller === 1
        ? game119.currentGameState.player1.deck
        : game119.currentGameState.player2.deck;
      if (deck119.length === 0) return continuation;
      const topCard = deck119[deck119.length - 1];
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        helperText: `Draw ${CardTitle(topCard.cardId)}? Or discard it and heal 3 from your base.`,
        yesLabel: "Draw",
        noLabel: "Discard + Heal 3",
        onYes: null,
        continuation,
      };
    }
    case "SOR_188": { // Chopper — On Attack: Discard 1 card from the defending player's deck; if event, exhaust a resource.
      const game188 = GetGame();
      if (!game188) return continuation;
      const defenderPlayer188 = attacker.controller === 1 ? 2 : 1;
      const defenderState188 = game188.currentGameState[`player${defenderPlayer188}` as "player1" | "player2"];
      if (defenderState188.deck.length === 0) return continuation;
      return {
        type: "mill",
        cardId: attacker.cardId,
        player: attacker.controller,
        millingPlayer: defenderPlayer188,
        count: 1,
        continuation,
      } satisfies MillPending;
    }
    case "SOR_047": { // Kanan Jarrus — On Attack: You may discard 1 card from the defending player's deck
      // for each friendly SPECTRE unit. Heal 1 damage from your base for each different aspect.
      const game047 = GetGame();
      if (!game047) return continuation;
      const spectreCount = GetUnitsForPlayer(attacker.controller)
        .filter(u => UnitTraits(u).includes("Spectre")).length;
      if (spectreCount === 0) return continuation;
      const defenderPlayer = attacker.controller === 1 ? 2 : 1;
      const defenderState = defenderPlayer === 1
        ? game047.currentGameState.player1
        : game047.currentGameState.player2;
      if (defenderState.deck.length === 0) return continuation;
      const millPending: MillPending = {
        type: "mill",
        cardId: attacker.cardId,
        player: attacker.controller,
        millingPlayer: defenderPlayer,
        count: spectreCount,
        continuation,
      };
      return {
        type: "ability-option",
        player: attacker.controller,
        cardId: attacker.cardId,
        helperText: `Discard ${spectreCount} card(s) from the defending player's deck and heal your base for each different aspect?`,
        onYes: millPending,
        continuation,
      };
    }
    case "IC27_186": // reprint of SOR_236
    case "SOR_236": // R2-D2 — On Attack: Scry 1.
      return searchDeck("SOR_236", attacker.controller, 1, "scry", { continuation }) ?? continuation;
    case "SOR_238": // C-3PO — same as his When Played; the number prompt hands back to combat.
    case "IC27_188": // reprint of SOR_238
      return buildC3poNumberChoice(attacker.cardId, attacker.controller, continuation) ?? continuation;
    case "SOR_040": { // Avenger On Attack — opponent chooses a non-leader unit they control to defeat.
      return chooseAndDefeatUnit("SOR_040", attacker.controller, false, continuation);
    }
    case "ASH_006": { // Sabine Wren (deployed) — "The next unit you play this phase gains Shielded
                      // for this phase." Mandatory and targetless, unlike her front side, which
                      // has to buy it from the opponent first.
      const game006 = GetGame();
      if (game006) {
        game006.currentGameState.currentEffects.push({
          cardId: "ASH_006_next_shielded",
          duration: "Phase",
          affectedPlayer: attacker.controller,
        });
        game006.gameLog.push(`${CardTitle("ASH_006")}: the next unit played this phase gains Shielded.`);
      }
      return continuation;
    }
    case "ASH_011": { // Cad Bane (deployed) — "You MAY deal 1 damage to a unit with 2 or more
                      // remaining HP." Optional, unlike his front side.
      const targets011 = AllUnits().filter(u => UnitRemainingHp(u) >= 2);
      if (targets011.length === 0) return continuation;
      return optionalTarget("ASH_011", attacker.controller, targets011.map(u => u.playId),
        "Deal 1 damage to a unit with 2 or more remaining HP?", { yesLabel: "Deal 1", continuation });
    }
    case "ASH_015": { // Emperor Palpatine (deployed) — "You may choose ANOTHER exhausted friendly
                      // unit." Palpatine himself is excluded, and he is exhausted from attacking.
      const exhausted015 = GetUnitsForPlayer(attacker.controller)
        .filter(u => !u.ready && u.playId !== attacker.playId);
      if (exhausted015.length === 0) return continuation;
      return optionalTarget("ASH_015", attacker.controller, exhausted015.map(u => u.playId),
        "Give an Advantage token to another exhausted friendly unit for each other friendly unit?",
        { yesLabel: "Give tokens", continuation });
    }
    case "ASH_010": { // Bo-Katan Kryze (deployed) — "On Attack: If you control a unit in each
                      // arena, create a Mandalorian token." Same condition as her leader Action,
                      // but free.
      const game010 = GetGame();
      if (!game010) return continuation;
      const both010 = NumberOfUnitsInArena(attacker.controller, "Ground") > 0
        && NumberOfUnitsInArena(attacker.controller, "Space") > 0;
      if (both010) {
        CreateMandalorianToken(game010.currentGameState, attacker.controller, game010.gameLog, "ASH_010");
      }
      return continuation;
    }
    case "ASH_127": { // The Twins — the On Attack half of its shared Sentinel grant.
      return buildTwinsSentinel(attacker.controller, attacker.playId, continuation) ?? continuation;
    }
    case "IC27_024": // Grand Admiral Thrawn — the On Attack third of his Experience + Sentinel.
      return buildThrawnExperience(attacker.controller, attacker.playId, continuation);
    case "IC27_187": { // Jar Jar Binks — "On Attack: Discard a card from your deck. If it costs 6 or
                       // more, this unit gets +4/+0 for this attack." An empty deck discards nothing.
      const game187 = GetGame();
      if (!game187) return continuation;
      const [milled187] = DiscardFromTopOfDeck(game187.currentGameState, attacker.controller, 1, game187.gameLog, attacker.cardId);
      if (milled187 && CardCost(milled187) >= 6) {
        GivePowerMod(attacker.cardId, attacker, 4, "ForAttack", game187.gameLog);
      }
      return continuation;
    }
    case "LAW_005": // Jyn Erso (deployed) — "On Attack: If a friendly Rebel unit was defeated this
                    // phase, search the top 3 cards of your deck for a card and draw it."
      if (!UnitWasDefeatedThisPhase(attacker.controller, "Rebel")) return continuation;
      return searchDeck("LAW_005", attacker.controller, 3, "draw", { continuation }) ?? continuation;
    case "TS26_02": { // Anakin Skywalker (deployed) — "On Attack: Give a Shield token to another
                      // friendly unit that entered play this phase."
      const others02 = OtherFriendlyUnitsThatEnteredPlayThisPhase(attacker.controller, attacker.playId);
      if (others02.length === 0) return continuation;
      return mandatoryTarget("TS26_02_OA", attacker.controller, others02.map(u => u.playId), continuation);
    }
    case "TS26_06": { // Rex (deployed) — "On Attack: You may ready an exhausted enemy unit. If you do,
                      // the next event you play this phase costs 2 resources less."
      const exhausted06 = GetUnitsForPlayer(GetOtherPlayer(attacker.controller)).filter(u => !u.ready);
      if (exhausted06.length === 0) return continuation;
      return optionalTarget("TS26_06_OA", attacker.controller, exhausted06.map(u => u.playId),
        "Ready an exhausted enemy unit? (Your next event this phase costs 2 less.)", { yesLabel: "Ready", continuation });
    }
    case "TS26_03": // Maul (deployed) — the same choice as his Action and When Deployed.
      return buildMaulChoice(attacker.controller, continuation);
    case "TS26_01": { // Count Dooku (deployed) — "On Attack: Create 2 Battle Droid tokens."
      const game01 = GetGame();
      if (!game01) return continuation;
      CreateBattleDroid(game01.currentGameState, attacker.controller, game01.gameLog, "TS26_01");
      CreateBattleDroid(game01.currentGameState, attacker.controller, game01.gameLog, "TS26_01");
      return continuation;
    }
    case "LAW_017": { // Han Solo (deployed) — "On Attack: Defeat any number of friendly tokens. Deal
                      // damage to a unit equal to the number of tokens defeated this way."
      const game017 = GetGame();
      if (!game017) return continuation;
      return buildHanTokenDefeat(game017.currentGameState, attacker.controller, continuation);
    }
    case "LAW_012": { // Sebulba (deployed) — "On Attack: Discard a card from your deck."
      const game012 = GetGame();
      if (!game012) return continuation;
      DiscardFromTopOfDeck(game012.currentGameState, attacker.controller, 1, game012.gameLog, "LAW_012");
      return continuation;
    }
    case "TWI_034": { // General Grievous (Trophy Collector) — "On Attack: If this unit has 4 or
                      // more Lightsaber upgrades attached to him, defeat 4 enemy units." Not a
                      // "may": exactly 4 must be picked, or every enemy unit when there are fewer.
                      // The count is enforced where the picks are resolved.
      const sabers034 = attacker.upgrades.filter(u => TraitContains(u.cardId, "Lightsaber", attacker.controller, u.playId)).length;
      if (sabers034 < 4) return continuation;
      const enemies034 = GetUnitsForPlayer(attacker.controller === 1 ? 2 : 1);
      if (enemies034.length === 0) return continuation;
      const required034 = Math.min(4, enemies034.length);
      return {
        type: "ability-target",
        cardId: "TWI_034",
        player: attacker.controller,
        fromPlayIds: enemies034.map(u => u.playId),
        needsMultiple: true,
        maxTargets: 4,
        helperText: `Choose ${required034} enemy unit${required034 === 1 ? "" : "s"} to defeat.`,
        continuation,
      };
    }
    case "TWI_154": { // Mister Bones — "On Attack: If you have no cards in your hand, you may deal
                      // 3 damage to a ground unit." Any ground unit, either side.
      if (GetHand(attacker.controller).length > 0) return continuation;
      const ground154 = AllGroundUnits();
      if (ground154.length === 0) return continuation;
      return optionalTarget("TWI_154", attacker.controller, ground154.map(u => u.playId),
        "Deal 3 damage to a ground unit?", { yesLabel: "Deal 3", continuation });
    }
    case "TWI_048": { // Obi-Wan's Aethersprite — the On Attack half of its shared ability.
      return buildAethersprite(attacker.controller, attacker.playId, continuation);
    }
    case "TWI_147": { // Anakin Skywalker (Maverick Mentor) — "Coordinate — On Attack: Draw a
                      // card." Coordinate turns on at 3+ friendly units; re-checked here because
                      // units can leave play between the trigger being queued and resolving.
      if (!IsCoordinateActive(attacker.controller)) return continuation;
      const game147 = GetGame();
      if (game147) DrawCardForPlayer(game147.currentGameState, game147.gameLog, attacker.controller);
      return continuation;
    }
    case "TWI_063": { // Vulture Interceptor Wing — "On Attack: Give an enemy unit -1/-1 for this
                      // phase." Any enemy unit, not just the defender or this arena.
      const enemies063 = GetUnitsForPlayer(attacker.controller === 1 ? 2 : 1);
      if (enemies063.length === 0) return continuation;
      return mandatoryTarget("TWI_063", attacker.controller, enemies063.map(u => u.playId), continuation);
    }
    case "TWI_084": { // Kraken — "On Attack: Give each friendly token unit +1/+1 for this phase."
      const game084 = GetGame();
      if (!game084) return continuation;
      for (const u of GetUnitsForPlayer(attacker.controller)) {
        const unit084 = Unit.FromInterface(u);
        if (!unit084.IsTokenUnit()) continue;
        GiveStatModForPhase("TWI_084", unit084, 1, game084.gameLog);
      }
      return continuation;
    }
    case "ASH_133": { // Trask Walker — the same choice its When Played offers.
      return buildTraskWalkerChoice(attacker.controller, continuation) ?? continuation;
    }
    case "SEC_011": { // Governor Pryce (deployed) — "On Attack: Create a Spy token."
      const game011 = GetGame();
      if (game011) CreateSpy(game011.currentGameState, attacker.controller, game011.gameLog, "SEC_011");
      return continuation;
    }
    case "TWI_165": { // Kit Fisto — "Coordinate — On Attack: You may deal 3 damage to a ground unit."
                      // Optional, any ground unit (either side). HasOnAttack already gates this on
                      // Coordinate being active, but re-check: units can leave play mid-attack.
      if (!IsCoordinateActive(attacker.controller)) return continuation;
      const ground165 = AllGroundUnits();
      if (ground165.length === 0) return continuation;
      return optionalTarget("TWI_165", attacker.controller, ground165.map(u => u.playId),
        "Deal 3 damage to a ground unit?", { yesLabel: "Deal 3", continuation });
    }
    case "SEC_204": { // Blue Ace — "On Attack: Ready an exhausted enemy unit."
                      // Mandatory, but only EXHAUSTED ENEMY units are legal, so with none in
                      // play it simply does not fire (readying an enemy is a drawback).
      const enemy204 = GetUnitsForPlayer(attacker.controller === 1 ? 2 : 1)
        .filter(u => !u.ready);
      if (enemy204.length === 0) return continuation;
      return mandatoryTarget("SEC_204", attacker.controller, enemy204.map(u => u.playId), continuation);
    }
    case "SEC_197": { // Furtive Handmaiden — "On Attack: You may discard a card from your hand.
                      // If you do, draw a card." The draw rides on the discard pending's
                      // thenDrawForPlayer, so it cannot fire without the discard landing.
      const player197 = attacker.controller;
      if (GetHand(player197).length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "SEC_197",
        player: player197,
        sourcePlayId: attacker.playId,
        helperText: "Discard a card from your hand to draw a card?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: {
          type: "discard-from-hand",
          targetPlayer: player197,
          count: 1,
          thenDrawForPlayer: player197,
          continuation,
        } satisfies DiscardFromHandPending,
        continuation,
      } satisfies AbilityOptionPending;
    }
    case "SEC_188": { // Darth Traya "On Attack: You may ready a non-unit leader."
      const game188 = GetGame();
      if (!game188) return continuation;
      const gs188 = game188.currentGameState;
      // "non-unit leader" = still in the leader zone (not deployed), and only an exhausted
      // one is worth readying. Either player's leader is a legal target.
      const eligible188: string[] = [];
      if (!gs188.player1.leader.deployed && !gs188.player1.leader.ready) eligible188.push("player1.leader");
      if (!gs188.player2.leader.deployed && !gs188.player2.leader.ready) eligible188.push("player2.leader");
      if (eligible188.length === 0) return continuation;
      return optionalTarget("SEC_188", attacker.controller, eligible188,
        "You may ready a non-unit leader.", { continuation });
    }
    case "LOF_045": { // Yaddle "On Attack: Each other friendly Jedi unit gains Restore 1 for this phase."
      const game045 = GetGame();
      if (!game045) return continuation;
      const otherJedi = GetUnitsForPlayer(attacker.controller).filter(
        u => u.playId !== attacker.playId && TraitContains(u.cardId, "Jedi", attacker.controller, u.playId),
      );
      // One targeted effect per unit — RestoreAmount() reads these by targetPlayId.
      for (const jedi of otherJedi) {
        game045.currentGameState.currentEffects.push({
          cardId: "LOF_045",
          duration: "Phase",
          affectedPlayer: attacker.controller,
          targetPlayId: jedi.playId,
        });
      }
      if (otherJedi.length > 0) {
        game045.gameLog.push(`${CardTitle("LOF_045")}: ${otherJedi.length} other friendly Jedi unit(s) gained Restore 1 this phase.`);
      }
      return continuation;
    }
    case "SEC_004": { // Leia Organa (deployed) — "On Attack: You may disclose ... If you do, give an
                      // Experience token to a unit that doesn't share an aspect with the disclosed card."
      if (!CanDiscloseAnyOf(attacker.controller, SEC_004_ASPECTS)) return continuation;
      return {
        type: "ability-option",
        cardId: "SEC_004",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Disclose an aspect to give an Experience token to a unit that doesn't share it?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId: "SEC_004", player: attacker.controller },
        continuation,
      };
    }
    case "LOF_002": { // Mother Talzin (deployed) — "On Attack: You may give a unit -1/-1 for this phase."
      const units002 = AllUnits();
      if (units002.length === 0) return continuation;
      return optionalTarget("LOF_002", attacker.controller, units002.map(u => u.playId),
        "Give a unit -1/-1 for this phase?", { continuation });
    }
    case "JTL_147": { // Black One "On Attack: If you control Poe Dameron (as a unit, upgrade, or
                      // leader), you may deal 1 damage to a unit."
      if (!PlayerControlsCardWithTitle(attacker.controller, "Poe Dameron")) return continuation;
      return optionalTarget("JTL_147", attacker.controller, AllUnits().map(u => u.playId),
        "You may deal 1 damage to a unit.", { continuation });
    }
    case "JTL_151": { // Red Five "On Attack: You may deal 2 damage to a damaged unit."
      const damaged151 = AllUnits().filter(u => u.damage > 0);
      if (damaged151.length === 0) return continuation; // nothing damaged — no prompt
      return optionalTarget("JTL_151", attacker.controller, damaged151.map(u => u.playId),
        "You may deal 2 damage to a damaged unit.", { continuation });
    }
    case "SOR_007": { // Grand Moff Tarkin (deployed) "On Attack: You may give an Experience token
                      // to another Imperial unit." "Another" excludes Tarkin himself.
      const imperial007 = AllUnits().filter(u =>
        u.playId !== attacker.playId && TraitContains(u.cardId, "Imperial", u.controller, u.playId));
      if (imperial007.length === 0) return continuation;
      return optionalTarget("SOR_007", attacker.controller, imperial007.map(u => u.playId),
        "You may give an Experience token to another Imperial unit.",
        { yesLabel: "Give Experience", continuation });
    }
    case "SOR_011": { // Grand Inquisitor (deployed) "On Attack: You may deal 1 damage to another
                      // friendly unit with 3 or less power and ready it."
      const eligible011 = GetUnitsForPlayer(attacker.controller).filter(u =>
        u.playId !== attacker.playId && Unit.FromInterface(u).CurrentPower() <= 3);
      if (eligible011.length === 0) return continuation;
      return optionalTarget("SOR_011_onattack", attacker.controller, eligible011.map(u => u.playId),
        "You may deal 1 damage to another friendly unit with 3 or less power and ready it.",
        { yesLabel: "Deal 1 and ready", continuation });
    }
    case "SHD_004": { // Rey (deployed) "On Attack: You may give an Experience token to a unit with
                      // 2 or less power." No "another" clause — Rey herself is legal if she fits.
      const eligible004 = AllUnits().filter(u => Unit.FromInterface(u).CurrentPower() <= 2);
      if (eligible004.length === 0) return continuation;
      return optionalTarget("SHD_004", attacker.controller, eligible004.map(u => u.playId),
        "You may give an Experience token to a unit with 2 or less power.",
        { yesLabel: "Give Experience", continuation });
    }
    case "IC27_005": { // Darth Maul (deployed) "On Attack: You may deal 1 damage to a unit." Any
                       // unit, Maul himself included.
      return optionalTarget("IC27_005", attacker.controller, AllUnits().map(u => u.playId),
        "You may deal 1 damage to a unit.", { yesLabel: "Deal 1 damage", continuation });
    }
    case "IC27_002": { // Rey (deployed) "On Attack: You may give an Experience token to a damaged
                       // unit." No "another" clause — a damaged Rey is legal.
      const damaged002 = AllUnits().filter(u => u.damage > 0);
      if (damaged002.length === 0) return continuation;
      return optionalTarget("IC27_002", attacker.controller, damaged002.map(u => u.playId),
        "You may give an Experience token to a damaged unit.",
        { yesLabel: "Give Experience", continuation });
    }
    case "SHD_003": { // Finn (deployed) "On Attack: You may defeat a friendly upgrade on a unit.
                      // If you do, give a Shield token to that unit."
      const upgrades003 = AllUnits()
        .flatMap(u => u.upgrades.filter(upg => upg.controller === attacker.controller).map(upg => upg.playId));
      if (upgrades003.length === 0) return continuation;
      return optionalTarget("SHD_003", attacker.controller, upgrades003,
        "You may defeat a friendly upgrade to give its unit a Shield token.",
        { yesLabel: "Defeat upgrade", continuation });
    }
    case "SOR_005": { // Luke Skywalker (deployed) "On Attack: You may give another unit a Shield
                      // token." "Another" excludes Luke himself; either side's units are legal.
      const others005 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (others005.length === 0) return continuation;
      return optionalTarget("SOR_005", attacker.controller, others005.map(u => u.playId),
        "You may give another unit a Shield token.", { yesLabel: "Give Shield", continuation });
    }
    case "SOR_010": { // Darth Vader "On Attack: You may deal 2 damage to a unit."
      return optionalTarget("SOR_010", attacker.controller, AllUnits().map(u => u.playId),
        "You may deal 2 damage to a unit.", { continuation });
    }
    case "SOR_131": { // Fifth Brother "On Attack: You may deal 1 damage to this unit and 1 damage to another ground unit."
      const otherGround131 = AllGroundUnits().filter(u => u.playId !== attacker.playId);
      return {
        type: "ability-option",
        cardId: "SOR_131",
        player: attacker.controller,
        helperText: "Deal 1 damage to Fifth Brother and 1 damage to another ground unit?",
        yesLabel: "Deal",
        noLabel: "Skip",
        onYes: otherGround131.length > 0
          ? { type: "ability-target", cardId: "SOR_131", player: attacker.controller, sourcePlayId: attacker.playId, fromPlayIds: otherGround131.map(u => u.playId), continuation }
          : { type: "ability-target", cardId: "SOR_131_self", player: attacker.controller, sourcePlayId: attacker.playId, fromPlayIds: [attacker.playId], continuation },
        continuation,
      };
    }
    case "TWI_094": { // Shaak Ti — On Attack: Create a Clone Trooper token.
      const game094 = GetGame();
      if (game094) CreateCloneTrooper(game094.currentGameState, attacker.controller, game094.gameLog, attacker.cardId);
      return continuation;
    }
    case "SOR_014": { // Sabine Wren "On Attack: Deal 1 damage to each enemy base."
      const game = GetGame();
      if (!game) return continuation;
      const gs = game.currentGameState;
      const opponentId: PlayerId = attacker.controller === 1 ? 2 : 1;
      DealDamageToBase(gs, opponentId, 1);
      return continuation;
    }
    case "SHD_012": { // Bo-Katan Kryze (deployed) "On Attack: You may deal 1 damage to a unit. If you attacked with another Mandalorian unit this phase, you may deal 1 damage to a unit."
      const allUnitPlayIds = AllUnits().map(u => u.playId);

      // "another Mandalorian" = a Mandalorian other than Bo-Katan herself
      const anotherMandalorianAttacked = UnitAttackedThisPhase(attacker.controller, "Mandalorian", true, attacker.playId);

      const secondStep: PendingResolution = anotherMandalorianAttacked
        ? {
            type: "ability-option",
            player: attacker.controller,
            cardId: "SHD_012_2",
            helperText: "You may deal 1 damage to a unit. (Another Mandalorian attacked this phase.)",
            onYes: {
              type: "ability-target",
              cardId: "SHD_012_2",
              player: attacker.controller,
              fromPlayIds: allUnitPlayIds,
              continuation,
            },
            continuation,
          }
        : continuation;

      return {
        type: "ability-option",
        player: attacker.controller,
        cardId: "SHD_012",
        helperText: "You may deal 1 damage to a unit.",
        onYes: {
          type: "ability-target",
          cardId: "SHD_012_1",
          player: attacker.controller,
          fromPlayIds: allUnitPlayIds,
          continuation: secondStep,
        },
        continuation: secondStep,
      };
    }
    case "TWI_186": { // San Hill — On Attack: For each friendly unit that was defeated this phase, ready a friendly resource.
      const game186 = GetGame();
      if (!game186) return continuation;
      const gs186 = game186.currentGameState;
      const defeatedCount = gs186.roundState.cardsLeftPlayThisPhase
        .filter(c => c.fromPlayer === attacker.controller && (c.reason === "defeated" || c.reason === "token-defeated"))
        .length;
      if (defeatedCount > 0) {
        const pState186 = attacker.controller === 1 ? gs186.player1 : gs186.player2;
        let readied = 0;
        for (const resource of pState186.resources) {
          if (!resource.ready && readied < defeatedCount) {
            resource.ready = true;
            readied++;
          }
        }
        if (readied > 0)
          game186.gameLog.push(`${CardTitle(attacker.cardId)}: readied ${readied} resource(s).`);
      }
      return continuation;
    }
    case "TWI_005": { // Count Dooku leader unit — On Attack: The next Separatist card you play this phase gains Exploit 3.
      const game = GetGame();
      if (!game) return continuation;
      game.currentGameState.currentEffects.push({
        cardId: "TWI_005-L",
        duration: "Phase",
        affectedPlayer: attacker.controller,
      });
      game.gameLog.push(`${CardTitle(attacker.cardId)}: The next Separatist card you play this phase gains Exploit 3.`);
      return continuation;
    }
    case "IC27_001": { // Darth Vader (deployed) — "On Attack: You may defeat another friendly unit.
                       // If you do, draw a card and heal 2 damage from your base."
      const others001 = GetUnitsForPlayer(attacker.controller).filter(u => u.playId !== attacker.playId);
      if (others001.length === 0) return continuation;
      return optionalTarget("IC27_001_OA", attacker.controller, others001.map(u => u.playId),
        "Defeat another friendly unit to draw a card and heal 2 damage from your base?",
        { yesLabel: "Defeat", continuation });
    }
    case "LAW_006": { // Vel Sartha (deployed) — "On Attack: You may give an Experience token to a
                      // unit. If you do, an opponent creates a Credit token." Vel herself is a unit.
      return optionalTarget("LAW_006_OA", attacker.controller, AllUnits().map(u => u.playId),
        "Give an Experience token to a unit? (An opponent creates a Credit token.)",
        { yesLabel: "Give XP", continuation });
    }
    case "IC27_008": { // Princess Leia (deployed) — "On Attack: Draw a card, then put a card from
                       // your hand on the top or bottom of your deck." Same as her leader Action.
      const game008L = GetGame();
      if (!game008L) return continuation;
      return buildLeiaDrawAndReturn(game008L.currentGameState, game008L.gameLog, attacker.controller, continuation);
    }
    case "SOR_006": { // Emperor Palpatine — "On Attack: You may defeat another friendly unit. If you do, deal 1 damage to a unit and draw a card."
      const friendlies006 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId);
      if (friendlies006.length === 0) return continuation;
      const allUnits006 = AllUnits();
      return {
        type: "ability-option",
        player: attacker.controller,
        cardId: "SOR_006_OA",
        helperText: "You may defeat another friendly unit. If you do, deal 1 damage to a unit and draw a card.",
        onYes: {
          type: "ability-target",
          cardId: "SOR_006_OA",
          player: attacker.controller,
          fromPlayIds: friendlies006.map(u => u.playId),
          continuation: {
            type: "ability-target",
            cardId: "SOR_006_OA2",
            player: attacker.controller,
            fromPlayIds: allUnits006.map(u => u.playId),
            continuation,
          },
        },
        continuation,
      };
    }
    case "JTL_018": // Kazuda Xiono (deployed) — "On Attack: Choose any number of friendly units. They lose all abilities for this round."
      return kazudaSilencePending(attacker, continuation);
    case "JTL_008": { // Wedge Antilles (deployed) — "On Attack: The next Pilot card you play this
                      // phase costs 1 resource less. (This includes Piloting costs.)"
      const game008 = GetGame();
      if (game008) {
        game008.currentGameState.currentEffects.push({
          cardId: "JTL_008_next_pilot",
          duration: "Phase",
          affectedPlayer: attacker.controller,
        });
        game008.gameLog.push(`${CardTitle("JTL_008")}: the next Pilot card you play this phase costs 1 resource less.`);
      }
      return continuation;
    }
    case "SOR_017": { // Han Solo (deployed) — "On Attack: Put the top card of your deck into play as
                      // a resource and ready it. At the start of the next action phase, defeat a
                      // resource you control." Both halves are mandatory — no prompt.
      const game017 = GetGame()!;
      ResourceTopCardOfDeck(game017.currentGameState, attacker.controller, game017.gameLog, "SOR_017", { ready: true });
      game017.currentGameState.currentEffects.push({
        cardId: "SOR_017_delayed_resource_defeat",
        duration: "UntilStartOfNextActionPhase",
        affectedPlayer: attacker.controller,
      });
      game017.gameLog.push(`${CardTitle("SOR_017")}: at the start of the next action phase, Player ${attacker.controller} defeats a resource.`);
      return continuation;
    }
    case "SHD_009": { // Hunter (deployed) — "On Attack: You may reveal a resource you control. If it
                      // shares a name with a friendly unique unit, return the resource to its
                      // owner's hand and put the top card of your deck into play as a resource."
      const gs009 = GetGame()!.currentGameState;
      const resources009 = (attacker.controller === 1 ? gs009.player1 : gs009.player2).resources;
      if (resources009.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "SHD_009_OA",
        player: attacker.controller,
        helperText: "Reveal a resource you control? (If it shares a name with a friendly unique unit, return it to hand and resource the top card of your deck.)",
        yesLabel: "Reveal",
        noLabel: "Skip",
        onYes: {
          // Shares the leader Action's resolution.
          type: "ability-target",
          cardId: "SHD_009_reveal",
          player: attacker.controller,
          fromPlayIds: resources009.map(r => r.playId),
          continuation,
        },
        continuation,
      };
    }
    case "LAW_013": { // Chewbacca (deployed) — "On Attack: You may defeat a friendly resource. If you do, deal 2 damage to a unit and create a Credit token."
      const gs013 = GetGame()!.currentGameState;
      const resources013 = (attacker.controller === 1 ? gs013.player1 : gs013.player2).resources;
      if (resources013.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: "LAW_013_OA",
        player: attacker.controller,
        helperText: "You may defeat a friendly resource. If you do, deal 2 damage to a unit and create a Credit token.",
        yesLabel: "Defeat a resource",
        noLabel: "Skip",
        onYes: {
          // Shares the leader Action's resolution chain: defeat the resource, then damage + Credit.
          type: "ability-target",
          cardId: "LAW_013_resource",
          player: attacker.controller,
          fromPlayIds: resources013.map(r => r.playId),
          continuation,
        },
        continuation,
      };
    }
    case "SEC_065": { // Nala Se — On Attack: You may disclose Vigilance×Vigilance. If you do, heal up to 4 from other units.
      if (!CanDisclose(attacker.controller, ["Vigilance", "Vigilance"])) return continuation;
      const otherUnits065 = AllUnits()
        .filter(u => u.playId !== attacker.playId).map(u => u.playId);
      if (otherUnits065.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        revealsFromHand: attacker.controller, // SEC_065 disclose
        helperText: "Disclose Vigilance×Vigilance to heal up to 4 damage from other units?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: {
          type: "spread-heal",
          cardId: "SEC_065",
          player: attacker.controller,
          maxHeal: 4,
          eligiblePlayIds: otherUnits065,
          continuation,
        } satisfies SpreadHealPending,
        continuation,
      };
    }
    case "SEC_085": { // Vice Admiral Rampart — On Attack: You may disclose CommandCommandVillainy. If you do, give an Experience token to each of up to 2 other units.
      if (!CanDisclose(attacker.controller, ["Command", "Command", "Villainy"])) return continuation;
      const otherUnits085 = AllUnits().filter(u => u.playId !== attacker.playId);
      if (otherUnits085.length === 0) return continuation;
      return {
        type: "ability-option",
        cardId: attacker.cardId,
        player: attacker.controller,
        revealsFromHand: attacker.controller, // SEC_085 disclose
        helperText: "Disclose CommandCommandVillainy to give an Experience token to each of up to 2 other units?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: {
          type: "give-xp-multiple",
          cardId: "SEC_085",
          player: attacker.controller,
          maxCount: 2,
          eligiblePlayIds: otherUnits085.map(u => u.playId),
          continuation,
        } satisfies GiveXpMultiplePending,
        continuation,
      };
    }
    case "SHD_142": // Pre Vizsla — the On Attack half of his When Played/On Attack.
      return buildPreVizslaOffer(attacker.controller, attacker.playId, continuation);
    case "SHD_046": { // Rey (Keeping the Past) — "On Attack: You may heal 2 damage from a unit. If
                      // it's a non-Heroism unit, give a Shield token to it." Any unit — damaged or
                      // not, Rey included — since the Shield rider matters on its own.
      const units046 = AllUnits();
      return optionalTarget("SHD_046", attacker.controller, units046.map(u => u.playId),
        "Heal 2 damage from a unit? A non-Heroism unit also gets a Shield token.",
        { yesLabel: "Heal 2", sourcePlayId: attacker.playId, continuation });
    }
    case "SHD_141": { // Kylo Ren (Killing the Past) — "On Attack: Give a unit +2/+0 for this phase.
                      // If it's a non-Villainy unit, also give an Experience token to it."
                      // Mandatory; any unit, Kylo included.
      const units141 = AllUnits();
      return mandatoryTarget("SHD_141", attacker.controller, units141.map(u => u.playId), continuation);
    }
    case "IC27_191": // reprint of LOF_250
    case "SOR_059": // 2-1B Surgical Droid — On Attack: You may heal 2 damage from another unit.
    case "LOF_250": { // Medical Frigate — same text.
      const damagedOthers059 = AllUnits()
        .filter(u => u.playId !== attacker.playId && u.damage > 0);
      if (damagedOthers059.length === 0) return continuation;
      return optionalTarget(attacker.cardId, attacker.controller,
        damagedOthers059.map(u => u.playId),
        "Heal 2 damage from another unit?",
        { yesLabel: "Heal 2", sourcePlayId: attacker.playId, continuation });
    }
    case "JTL_004": { // Rose Tico (deployed) — On Attack: You may heal 2 damage from a Vehicle unit.
      const damagedVehicles004 = AllUnits()
        .filter(u => u.damage > 0 && TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      if (damagedVehicles004.length === 0) return continuation;
      return optionalTarget(attacker.cardId, attacker.controller,
        damagedVehicles004.map(u => u.playId),
        "Heal 2 damage from a Vehicle unit?",
        { yesLabel: "Heal 2", sourcePlayId: attacker.playId, continuation });
    }
    case "LOF_015": { // Cal Kestis (deployed) — On Attack: An opponent chooses a ready unit they
                      // control. Exhaust that unit.
      const opp015 = attacker.controller === 1 ? 2 : 1;
      const readyEnemy015 = GetUnitsForPlayer(opp015).filter(u => u.ready);
      if (readyEnemy015.length === 0) return continuation;
      return {
        type: "ability-target",
        cardId: "LOF_015",
        player: attacker.controller,
        fromPlayIds: readyEnemy015.map(u => u.playId),
        continuation,
      };
    }
    case "LOF_014": { // Grand Inquisitor (deployed) — On Attack: The defender gets -2/-0 for this attack.
      if (continuation.target.type === "unit") {
        const game014 = GetGame();
        const def014 = AllUnits().find(u => u.playId === (continuation.target as { playId: string }).playId);
        if (game014 && def014) {
          GivePowerMod("LOF_014", def014, -2, "ForAttack", game014.gameLog);
          game014.gameLog.push(`${CardTitle("LOF_014")}: defender gets -2/-0 for this attack.`);
        }
      }
      return continuation;
    }
    case "LOF_009": { // Darth Maul (deployed) — On Attack: Deal 1 damage to a unit and 1 damage to a
                      // different unit.
      const game009 = GetGame();
      if (!game009) return continuation;
      const units009 = AllUnits();
      if (units009.length === 0) return continuation;
      return {
        type: "ability-target",
        cardId: "LOF_009_a",
        player: attacker.controller,
        fromPlayIds: units009.map(u => u.playId),
        continuation,
      };
    }
    case "LAW_011": { // Darth Vader (deployed) — "On Attack: Discard any number of cards from your
                      // hand. Deal damage to a unit or base equal to the number of cards discarded
                      // this way." An empty hand means there is nothing to offer.
      const hand011 = GetHand(attacker.controller);
      if (hand011.length === 0) return continuation;
      return {
        type: "discard-from-hand",
        targetPlayer: attacker.controller,
        count: hand011.length,
        upTo: true, // "any number" — the player ends the step with an empty selection
        thenDamageEqualToDiscarded: "LAW_011",
        continuation,
      } satisfies DiscardFromHandPending;
    }
    case "TWI_246": { // Tranquility — "On Attack: Each of the next 3 Republic cards you play this
                      // phase costs 1 resource less." Unlike the one-shot discounts, this one
                      // carries a charge count; attacking again tops it back up by 3.
      const game246 = GetGame();
      if (game246) {
        const gs246 = game246.currentGameState;
        const existing246 = gs246.currentEffects.find(
          e => e.cardId === "TWI_246" && e.affectedPlayer === attacker.controller);
        if (existing246) existing246.value = (existing246.value ?? 0) + 3;
        else gs246.currentEffects.push({ cardId: "TWI_246", duration: "Phase", affectedPlayer: attacker.controller, value: 3 });
        game246.gameLog.push(`${CardTitle("TWI_246")}: each of the next 3 Republic cards you play this phase costs 1 resource less.`);
      }
      return continuation;
    }
    case "LAW_214": { // Boba Fett — "When Played/On Attack: You may pay 1 resource. If you do,
                      // deal 3 damage to a ground unit." Same offer as his When Played.
      if (AllGroundUnits().length === 0) return continuation;
      return optionalPayResource("LAW_214", attacker.controller,
        "Pay 1 resource to deal 3 damage to a ground unit?",
        { sourcePlayId: attacker.playId, continuation }) ?? continuation;
    }
    case "ASH_248": { // Neel — On Attack: The next unit you play this phase with 1 or less power
                      // enters play ready. Same effect as his When Played; re-arming is idempotent.
      const game248 = GetGame();
      if (game248 && !game248.currentGameState.currentEffects.some(e => e.cardId === "ASH_248" && e.affectedPlayer === attacker.controller)) {
        game248.currentGameState.currentEffects.push({ cardId: "ASH_248", duration: "Phase", affectedPlayer: attacker.controller });
        game248.gameLog.push(`${CardTitle("ASH_248")}: the next unit you play this phase with 1 or less power enters play ready.`);
      }
      return continuation;
    }
    case "LOF_005": { // Morgan Elsbeth (deployed) — On Attack: The next unit you play this phase costs
                      // 1 resource less if it shares a keyword with a friendly unit.
      const game005 = GetGame();
      if (game005 && !game005.currentGameState.currentEffects.some(e => e.cardId === "LOF_005" && e.affectedPlayer === attacker.controller)) {
        game005.currentGameState.currentEffects.push({ cardId: "LOF_005", duration: "Phase", affectedPlayer: attacker.controller });
        game005.gameLog.push(`${CardTitle("LOF_005")}: next keyword-sharing unit you play this phase costs 1 less.`);
      }
      return continuation;
    }
    case "JTL_010": { // Captain Phasma (deployed) — On Attack: If you played another First Order card
                      // this phase, you may deal 1 damage to a unit. If you do, deal 1 damage to a base.
      if (!CardWasPlayedThisPhase(attacker.controller, "First Order")) return continuation;
      const units010 = AllUnits();
      if (units010.length === 0) return continuation; // no unit to deal to → the whole ability is skipped
      // Accept → 1 to a chosen unit, then 1 to a chosen base, then combat. Decline → straight to combat.
      const baseStep010: PendingResolution = {
        type: "ability-target",
        cardId: "JTL_010_base",
        player: attacker.controller,
        fromPlayIds: [],
        fromZones: ["Base"],
        continuation,
      };
      return {
        type: "ability-option",
        cardId: "JTL_010",
        player: attacker.controller,
        sourcePlayId: attacker.playId,
        helperText: "Deal 1 damage to a unit (then 1 to a base)?",
        yesLabel: "Deal 1",
        noLabel: "Skip",
        onYes: {
          type: "ability-target",
          cardId: "JTL_010_unit",
          player: attacker.controller,
          fromPlayIds: units010.map(u => u.playId),
          continuation: baseStep010,
        },
        continuation,
      };
    }
    case "SOR_206": { // Mining Guild TIE Fighter — On Attack: You may pay 2. If you do, draw a card.
      const game206 = GetGame();
      if (!game206) return continuation;
      const pState206 = attacker.controller === 1 ? game206.currentGameState.player1 : game206.currentGameState.player2;
      if (pState206.resources.filter(r => r.ready).length < 2) return continuation;
      return {
        type: "ability-option",
        player: attacker.controller,
        cardId: attacker.cardId,
        sourcePlayId: attacker.playId,
        helperText: "Pay 2 resources to draw a card?",
        yesLabel: "Pay 2",
        noLabel: "Skip",
        onYes: null,
        continuation,
      };
    }
    case "SOR_050": { // The Ghost — On Attack: You may give a Shield token to another SPECTRE unit.
      const spectres050 = GetUnitsForPlayer(attacker.controller)
        .filter(u => u.playId !== attacker.playId && TraitContains(u.cardId, "Spectre", attacker.controller, u.playId));
      if (spectres050.length === 0) return continuation;
      return optionalTarget(attacker.cardId, attacker.controller, spectres050.map(u => u.playId),
        "Give a Shield token to another Spectre unit?",
        { yesLabel: "Give Shield", sourcePlayId: attacker.playId, continuation });
    }
    case "SOR_116": { // Steadfast Battalion (General Grievous) — On Attack: If you control a leader unit, give a friendly unit +2/+2 for this phase.
      const leader116 = GetLeaderForPlayer(attacker.controller);
      if (!leader116.deployed) return continuation;
      const friendlies116 = GetUnitsForPlayer(attacker.controller);
      if (friendlies116.length === 0) return continuation;
      return optionalTarget(attacker.cardId, attacker.controller, friendlies116.map(u => u.playId),
        "Give a friendly unit +2/+2 for this phase?",
        { yesLabel: "Give +2/+2", sourcePlayId: attacker.playId, continuation });
    }
    case "SOR_158": { // Jedha Agitator (Cassian Andor) — On Attack: If you control a leader unit, deal 2 damage to a ground unit or base.
      const leader158 = GetLeaderForPlayer(attacker.controller);
      if (!leader158.deployed) return continuation;
      const game158 = GetGame();
      if (!game158) return continuation;
      const gs158 = game158.currentGameState;
      const groundAndBases158 = [
        ...gs158.player1.groundArena.map(u => u.playId),
        ...gs158.player2.groundArena.map(u => u.playId),
        "player1.base",
        "player2.base",
      ];
      return mandatoryTarget(attacker.cardId, attacker.controller, groundAndBases158, continuation);
    }
    case "SOR_208": { // Outer Rim Headhunter (Swoop Racer) — On Attack: If you control a leader unit, you may exhaust a non-leader unit.
      const leader208 = GetLeaderForPlayer(attacker.controller);
      if (!leader208.deployed) return continuation;
      const nonLeaders208 = AllUnits().filter(u => !IsLeaderUnit(u));
      if (nonLeaders208.length === 0) return continuation;
      return optionalTarget(attacker.cardId, attacker.controller, nonLeaders208.map(u => u.playId),
        "Exhaust a non-leader unit?",
        { yesLabel: "Exhaust", sourcePlayId: attacker.playId, continuation });
    }
    case "SOR_142": { // Explosives Artist — On Attack: You may deal 1 damage to the defender or to a base.
      const opponent142 = attacker.controller === 1 ? 2 : 1;
      // Build eligible targets: the defender (unit or base) + any base
      const targets142: string[] = [];
      if (continuation.target.type === "unit") targets142.push(continuation.target.playId);
      targets142.push(`player${opponent142}.base`, `player${attacker.controller}.base`);
      return optionalTarget("SOR_142", attacker.controller, targets142,
        "Deal 1 damage to the defender or a base?", { continuation });
    }
    case "SOR_244": { // Snowspeeder (Concord Dawn Interceptors) — On Attack: Exhaust an enemy Vehicle ground unit.
      const game244 = GetGame();
      if (!game244) return continuation;
      const gs244 = game244.currentGameState;
      const opponentId244 = attacker.controller === 1 ? 2 : 1;
      const enemyVehicles244 = (opponentId244 === 1 ? gs244.player1.groundArena : gs244.player2.groundArena)
        .filter(u => TraitContains(u.cardId, "Vehicle", opponentId244, u.playId));
      if (enemyVehicles244.length === 0) return continuation;
      return mandatoryTarget(attacker.cardId, attacker.controller, enemyVehicles244.map(u => u.playId), continuation);
    }
    default:
      return null; // this source has no innate On Attack ability
  }
}

/**
 * JTL_018 Kazuda Xiono — "On Attack: Choose any number of friendly units. They lose all
 * abilities for this round." Shared by his deployed side and his Pilot-upgrade side.
 * "Any number" includes zero, so the prompt is always satisfiable.
 */
function kazudaSilencePending(attacker: Unit, continuation: ResolveAttackPending): PendingResolution {
  const friendly = GetUnitsForPlayer(attacker.controller);
  if (friendly.length === 0) return continuation;
  return {
    type: "ability-target",
    cardId: "JTL_018_OA",
    player: attacker.controller,
    fromPlayIds: friendly.map(u => u.playId),
    needsMultiple: true,
    maxTargets: friendly.length,
    continuation,
  };
}

/**
 * IC27_151 R2-D2 (The First Protagonist) — "On Attack: Choose one: Ready a resource. / Deal 1
 * damage to a ground unit. / Look at the top card of your deck. You may discard it."
 *
 * Only the modes that can do something are offered, and a lone viable mode skips the menu.
 */
function buildR2D2FirstProtagonistChoice(
  player: PlayerId,
  continuation: ResolveAttackPending,
): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const pState = GetPlayer(game.currentGameState, player);
  const options: { id: string; label: string }[] = [];
  if (pState.resources.some(r => !r.ready)) options.push({ id: "ready", label: "Ready a resource" });
  if (AllGroundUnits().length > 0) options.push({ id: "deal", label: "Deal 1 damage to a ground unit" });
  if (pState.deck.length > 0) options.push({ id: "look", label: "Look at the top card of your deck" });
  if (options.length === 0) return continuation;
  if (options.length === 1) return R2D2FirstProtagonistMode(player, options[0].id, continuation);
  return { type: "choose-one", cardId: "IC27_151", player, options, continuation };
}

/** Resolves the chosen IC27_151 R2-D2 mode; `continuation` follows it. */
export function R2D2FirstProtagonistMode(
  player: PlayerId,
  mode: string,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const pState = GetPlayer(game.currentGameState, player);
  switch (mode) {
    case "ready": {
      // Resources are interchangeable, so the first exhausted one is readied.
      const resource = pState.resources.find(r => !r.ready);
      if (resource) {
        resource.ready = true;
        game.gameLog.push(`${CardTitle("IC27_151")}: readied a resource.`);
      }
      return continuation;
    }
    case "deal": {
      const grounds = AllGroundUnits();
      if (grounds.length === 0) return continuation;
      return mandatoryTarget("IC27_151", player, grounds.map(u => u.playId), continuation);
    }
    case "look": {
      // "Look at" moves nothing: leaving it keeps the card on top. The END of the deck is the top.
      const top = pState.deck[pState.deck.length - 1];
      if (!top) return continuation;
      return {
        type: "ability-option",
        cardId: "IC27_151_look",
        player,
        helperText: `Top card: ${CardTitle(top.cardId)}. Discard it?`,
        yesLabel: "Discard",
        noLabel: "Leave it",
        onYes: null,
        continuation,
      } satisfies AbilityOptionPending;
    }
    default:
      return continuation;
  }
}

/**
 * JTL_250 Sabine's Masterpiece — "On Attack: If you control a: Vigilance unit, heal 2 damage from a
 * base. Command unit, give an Experience token to a unit. Aggression unit, deal 1 damage to a unit
 * or a base. Cunning unit, exhaust or ready a resource."
 *
 * Every bullet is its own condition, so a board with several aspects does several things, in the
 * printed order. Built back to front so each step's continuation is the next qualifying step.
 */
export function buildSabinesMasterpiece(
  player: PlayerId,
  continuation: PendingResolution | null,
): PendingResolution | null {
  const game = GetGame();
  if (!game) return continuation;
  const gs = game.currentGameState;
  const bases = ["player1.base", "player2.base"];
  let next: PendingResolution | null = continuation;

  if (PlayerHasUnitWithAspectInPlay(player, "Cunning")) {
    // "a resource" names no controller, so either player's may be exhausted or readied. Only the
    // moves that would change something are offered; resources are interchangeable.
    const options: { id: string; label: string }[] = [];
    for (const p of ([player, player === 1 ? 2 : 1] as PlayerId[])) {
      const resources = GetPlayer(gs, p).resources;
      const whose = p === player ? "your" : "an opponent's";
      if (resources.some(r => !r.ready)) options.push({ id: `ready:${p}`, label: `Ready one of ${whose} resources` });
      if (resources.some(r => r.ready)) options.push({ id: `exhaust:${p}`, label: `Exhaust one of ${whose} resources` });
    }
    if (options.length > 0) {
      next = { type: "choose-one", cardId: "JTL_250_cunning", player, options, continuation: next } satisfies ChooseOnePending;
    }
  }
  if (PlayerHasUnitWithAspectInPlay(player, "Aggression")) {
    // Plain mandatoryTarget: the list holds bases too, which the unitsInPlay pruning would drop.
    next = mandatoryTarget("JTL_250_aggression", player, [...AllUnits().map(u => u.playId), ...bases], next);
  }
  if (PlayerHasUnitWithAspectInPlay(player, "Command")) {
    const units = AllUnits();
    if (units.length > 0) next = mandatoryUnitTarget("JTL_250_command", player, units.map(u => u.playId), next);
  }
  if (PlayerHasUnitWithAspectInPlay(player, "Vigilance")) {
    next = mandatoryTarget("JTL_250_vigilance", player, bases, next);
  }
  return next;
}
