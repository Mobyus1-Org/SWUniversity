import type { GameState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import {
  ActionAbilities, ActionAbilityCardId, ActionAbilityCost, ActionAbilityExhausts,
  UpgradeActionAvailable, UpgradeGrantsHostAction, UpgradeHostsOwnAction,
} from "@/server/engine/actions/action-ability";
import { attackPromptTargets } from "@/server/engine/attack-targets";
import { CardTitle, CardType } from "@/server/engine/card-db/generated";
import { IsTokenUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { playCost, spendableFor } from "@/server/engine/card-playability";
import {
  CanUnitAttack, GetAllUnits, GetPlayer, GetUnitByPlayId, GetUnitsForPlayer, IsLeaderUnit, LeaderHasUnitSide, TraitContains,
} from "@/server/engine/core-functions";
import { NameBlanked } from "@/server/engine/named-cards";
import { Unit } from "@/server/engine/unit";

// Why a move isn't allowed, or null when it is. Each is used twice: by the dispatch handler to
// refuse, and by legalMoves to leave the move off the list, so the two can't disagree.
// Play checks live with the play costs, in card-playability.ts.

/** The rule every top-level action shares. */
export function turnBlocker(game: GameState, player: PlayerId): string | null {
  if (game.defeatedPlayers.length > 0) return "The game is over.";
  if (player !== game.activePlayer) return "It is not your turn.";
  if (game.gamePhase !== "ActionPhase") return "That can only be done during the action phase.";
  return null;
}

export function attackBlocker(game: GameState, player: PlayerId, playId: string): string | null {
  const attacker = GetUnitByPlayId(game, playId);
  if (!attacker) return `No unit with playId ${playId}.`;
  if (attacker.controller !== player) return `Unit ${playId} is not controlled by Player ${player}.`;
  if (!attacker.ready) return `Unit ${playId} is exhausted.`;
  if (!CanUnitAttack(attacker)) return `${CardTitle(attacker.cardId)} can't attack.`;
  const { unitPlayIds, includesBase } = attackPromptTargets(game, { type: "attack-target", attackerPlayId: playId, source: "normal-attack" });
  if (unitPlayIds.length === 0 && !includesBase) return `${CardTitle(attacker.cardId)} has nothing it can attack.`;
  return null;
}

export function claimInitiativeBlocker(game: GameState): string | null {
  return game.initiativeClaimed ? "Initiative has already been claimed this round." : null;
}


// ---------------------------------------------------------------------------
// Leader
// ---------------------------------------------------------------------------

export function leaderActionBlocker(game: GameState, player: PlayerId): string | null {
  const leader = GetPlayer(game, player).leader;
  if (leader.deployed) return "Leader is already deployed as a unit.";
  if (!leader.ready) return "Leader is exhausted.";
  if (!ActionAbilities(leader.cardId, player).includes(leader.cardId)) return "Leader has no available ability.";
  if (spendableFor(game, player) < ActionAbilityCost(leader.cardId)) return "Not enough resources to use leader ability.";
  return null;
}

/** `costPaid`: SEC_008 after his discard. `viaTrigger`: ASH_018 deploying from his own ability. */
export function leaderDeployBlocker(
  game: GameState, player: PlayerId, opts: { costPaid?: boolean; viaTrigger?: boolean } = {},
): string | null {
  const leader = GetPlayer(game, player).leader;
  const bailDeploy = leader.cardId === "SEC_008";
  // ASH_018 Grogu has no Epic Action: he deploys only from his own triggered ability, which asks for
  // no payment and says nothing about the once-per-round Epic Action.
  const triggerOnlyDeploy = leader.cardId === "ASH_018";
  if (triggerOnlyDeploy && !opts.viaTrigger && !leader.deployed)
    return `${CardTitle("ASH_018")} deploys only when you play a unique unit that costs 4 or more.`;
  const viaTrigger = triggerOnlyDeploy && opts.viaTrigger === true;
  if (leader.deployed) return "Leader is already deployed.";
  if (leader.epicActionUsed && !bailDeploy && !viaTrigger) return "Leader epic action already used this round.";
  if (bailDeploy && !opts.costPaid) {
    if (!leader.ready) return `${CardTitle("SEC_008")} is exhausted.`;
    if (GetPlayer(game, player).hand.length < 2) return `${CardTitle("SEC_008")}: discard 2 cards from your hand to deploy him.`;
    return LeaderEpicDeployCondition(game, player, leader.cardId) ? null : "Deploy condition not met.";
  }
  // A double-sided leader (TWI_017) has no unit side at all — no cost, power or HP — so it can
  // never deploy. Without this a missing cost reads as 0 and it deploys for free as a 0/0 unit.
  if (!LeaderHasUnitSide(leader.cardId)) return `${CardTitle(leader.cardId)} has no unit side and cannot be deployed.`;

  // Some leaders deploy via a condition ("If you control N resources…") and pay nothing.
  const condition = viaTrigger ? true : LeaderEpicDeployCondition(game, player, leader.cardId);
  if (condition === null)
    return GetPlayer(game, player).resources.length < playCost(game, player, leader.cardId) ? "Not enough resources to deploy leader." : null;
  if (!condition) return "Epic Action deploy condition not met.";
  // JTL_014 Admiral Trench pays 3 on top of his 6-resource condition.
  if (leader.cardId === "JTL_014" && spendableFor(game, player) < 3) return "Not enough resources to deploy Admiral Trench.";
  return null;
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------

/**
 * Which Action a dispatch naming `requested` means on this unit. A unit with more than one Action
 * gets suffixed ids (`SHD_087-1`); an upgrade can grant its host one under the UPGRADE's id; a
 * bare or unknown id means the unit's own.
 */
export function unitAbilityId(unit: { cardId: string; upgrades: { cardId: string }[] }, requested: string | undefined): string {
  const granted = requested && unit.upgrades.some(u => u.cardId === requested) && UpgradeGrantsHostAction(requested);
  if (granted || requested === "TWI_047") return requested!;
  return requested && ActionAbilityCardId(requested) === unit.cardId ? requested : unit.cardId;
}

/** Whose units you may use Actions on: your own, plus LAW_156 (anyone) and TS26_15 (opponents). */
export function mayUseUnit(unit: { cardId: string; controller?: PlayerId }, player: PlayerId): boolean {
  return unit.controller === player || unit.cardId === "LAW_156" || unit.cardId === "TS26_15";
}

export function unitActionBlocker(game: GameState, player: PlayerId, playId: string, abilityId: string): string | null {
  const unit = GetUnitByPlayId(game, playId);
  if (!unit) return `No unit with playId ${playId}.`;
  if (!mayUseUnit(unit, player))
    return `Unit ${playId} is not controlled by Player ${player}.`;
  // Only an Action that costs "[Exhaust]" requires a ready unit.
  if (ActionAbilityExhausts(abilityId) && !unit.ready) return `${CardTitle(unit.cardId)} is exhausted.`;
  if (!ActionAbilities(unit.cardId, player, playId).includes(abilityId))
    return `${CardTitle(unit.cardId)} has no available action ability.`;
  if (spendableFor(game, player) < ActionAbilityCost(abilityId))
    return `Not enough resources to use ${CardTitle(unit.cardId)}'s ability.`;
  return null;
}

// ---------------------------------------------------------------------------
// Bases and base upgrades
// ---------------------------------------------------------------------------

export const isLimitedActionBase = (cardId: string) => BASE_LIMITED_ACTION_USES[cardId] !== undefined;

export function baseActionBlocker(game: GameState, player: PlayerId): string | null {
  const base = GetPlayer(game, player).base;
  if (NameBlanked(game, base.cardId, player)) return `${CardTitle(base.cardId)} has lost its abilities.`;

  const limit = BASE_LIMITED_ACTION_USES[base.cardId];
  if (limit !== undefined) {
    if (game.gamePhase !== "ActionPhase") return "Base ability can only be used during the action phase.";
    if (baseLimitedActionUses(game, player, base.cardId) >= limit)
      return `${CardTitle(base.cardId)}: this ability has already been used ${limit} times this game.`;
    if (base.cardId === "LOF_022") return null;
    if (base.cardId === "LOF_028")
      return GetUnitsForPlayer(player, true).length > 0 ? null : "Tomb of Eilram: no ready unit to exhaust.";
    return "This base has no implemented action.";
  }

  if (base.epicActionUsed) return "Base epic action already used this round.";
  if (game.gamePhase !== "ActionPhase") return "Base epic action can only be used during the action phase.";
  if (SPLASH_BASES.has(base.cardId)) return null;

  const hasNonLeader = () => GetAllUnits(game).some(u => !IsLeaderUnit(u));
  const unitInHand = () => GetPlayer(game, player).hand.some(c => CardType(c.cardId) === "Unit");
  switch (base.cardId) {
    case "SOR_019": return hasNonLeader() ? null : "Security Complex: no non-leader unit to target.";
    case "SOR_028": return hasNonLeader() ? null : "Jedha City: no non-leader unit to target.";
    case "SOR_025":
      return GetAllUnits(game).some(u => u.damage > 0 && !IsLeaderUnit(u)) ? null : "Tarkintown: no damaged non-leader unit to damage.";
    case "LAW_023": return unitInHand() ? null : "Great Pit of Carkoon: no unit in hand to discard.";
    case "TS26_10": return unitInHand() ? null : "Dooku's Palace: no unit in hand to play.";
    case "LAW_019": return friendlyTokenPlayIds(game, player).length > 0 ? null : "Alliance Outpost: you control no token to defeat.";
    case "LAW_029":
      return GetPlayer(game, player).resources.length > 0 && spendableFor(game, player) >= 1
        ? null : "Citadel Research Center: you can't pay 1 resource.";
    case "SOR_022": case "LAW_026": case "TS26_09": case "TS26_11": case "TS26_12": return null;
    default: return "This base has no implemented epic action.";
  }
}

export function baseUpgradeActionBlocker(game: GameState, player: PlayerId, upgradePlayId: string): string | null {
  const upgrade = [...(game.player1.base.upgrades ?? []), ...(game.player2.base.upgrades ?? [])].find(u => u.playId === upgradePlayId);
  if (!upgrade) return `No base upgrade with playId ${upgradePlayId}.`;
  if (!UpgradeHostsOwnAction(upgrade.cardId)) return `${CardTitle(upgrade.cardId)} has no action.`;
  if (upgrade.controller !== player) return "That upgrade is not yours.";
  if (!UpgradeActionAvailable(upgrade.cardId, player, upgrade.playId))
    return `${CardTitle(upgrade.cardId)} can't be used right now.`;
  return null;
}

// ---------------------------------------------------------------------------
// Card data the checks above read
// ---------------------------------------------------------------------------

/**
 * The 8 common LAW "splash" bases — "Epic Action: Play a card from your hand, ignoring 1 of its
 * Vigilance, Command, Aggression, or Cunning aspect penalties."
 */
export const SPLASH_BASES = new Set([
  "LAW_020", //Daimyo's Palace
  "LAW_021", //Coaxium Mine
  "LAW_022", //Aldhani Garrison
  "LAW_024", //Imperial Command Complex
  "LAW_025", //Contested Caverns
  "LAW_027", //Stygeon Spire
  "LAW_028", //Canto Bight
  "LAW_030", //Partisan Hideout
]);

/**
 * Bases whose printed ability is a plain "Action:" with a per-GAME use limit rather than a
 * once-only "Epic Action:". These do not touch `epicActionUsed` — the count lives in a Permanent
 * effect, which is what makes the limit survive the round rolling over.
 */
const BASE_LIMITED_ACTION_USES: Record<string, number> = {
  LOF_028: Number.MAX_SAFE_INTEGER, // Tomb of Eilram — no limit
  LOF_022: 3, // Mystic Monastery — "Use this ability no more than 3 times each game."
};

function baseLimitedActionUses(game: GameState, player: PlayerId, baseCardId: string): number {
  return game.currentEffects.find(
    e => e.cardId === `${baseCardId}_uses` && e.affectedPlayer === player,
  )?.value ?? 0;
}

/**
 * LAW_019 Alliance Outpost — "Epic Action [defeat a friendly token]: Give an Experience or Shield
 * token to a unit, or create a Credit token."
 * Step 1 is the COST: pick a friendly token to defeat. A "token" is either a token unit
 * (Battle Droid, X-Wing, Spy…) or a token upgrade (Experience, Shield, Advantage).
 */
export function friendlyTokenPlayIds(game: GameState, player: PlayerId): string[] {
  const pState = GetPlayer(game, player);
  const units = [...pState.groundArena, ...pState.spaceArena] as Unit[];
  const tokenUnits = units.filter(u => Unit.FromInterface(u).IsTokenUnit()).map(u => u.playId);
  // A token upgrade the player controls, wherever it is attached.
  const tokenUpgrades = GetAllUnits(game)
    .flatMap(u => u.upgrades)
    .filter(upg => IsTokenUpgrade(upg.cardId) && upg.controller === player)
    .map(upg => upg.playId);
  return [...tokenUnits, ...tokenUpgrades];
}

/**
 * Leaders whose Epic Action deploys "If you control N resources…" (or a related count)
 * rather than by paying their deploy cost. Returns whether the condition is met, or null
 * if the leader deploys normally (by paying).
 */
export function LeaderEpicDeployCondition(game: GameState, player: PlayerId, cardId: string): boolean | null {
  const p = GetPlayer(game, player);
  switch (cardId) {
    case "LOF_003": // Ahsoka Tano — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "TWI_004": // Yoda — If you control 7 or more resources.
      return p.resources.length >= 7;
    case "JTL_002": // Grand Admiral Thrawn (JTL) — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "ASH_004": // Grand Admiral Thrawn (ASH) — If you control 8 or more resources.
      return p.resources.length >= 8;
    case "ASH_005": // Luke Skywalker (I Can Save Him) — If you control 7 or more resources.
    case "IC27_001": // Darth Vader (No One to Stop Us) — If you control 7 or more resources.
    case "ASH_015": // Emperor Palpatine — If you control 7 or more resources.
    case "ASH_008": // Moff Gideon — If you control 7 or more resources.
      return p.resources.length >= 7;
    case "ASH_010": { // Bo-Katan Kryze — "If the number of resources you control PLUS the number
                      // of friendly Mandalorian units is 10 or more." The only deploy condition
                      // that counts anything other than resources, so she can deploy well below 10.
      const mandalorians = [...p.groundArena, ...p.spaceArena].filter(
        u => TraitContains(u.cardId, "Mandalorian", player, u.playId),
      ).length;
      return p.resources.length + mandalorians >= 10;
    }
    case "ASH_016": // Shin Hati (Eager Adversary) — If you control 6 or more resources.
    case "ASH_011": // Cad Bane (Still Faster than You) — If you control 6 or more resources.
    case "ASH_017": // Greef Karga — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "ASH_003": // Baylan Skoll — If you control 5 or more resources.
    case "ASH_012": // Vane — If you control 5 or more resources.
    case "ASH_006": // Sabine Wren (Bargaining on Belief) — If you control 5 or more resources.
    case "ASH_007": // Grand Admiral Sloane — If you control 5 or more resources.
    case "ASH_013": // Ezra Bridger (It's Now or Never) — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "SEC_009": // Mon Mothma — If you control 5 or more resources.
    case "ASH_001": // The Armorer — If you control 5 or more resources.
    case "HMW_001": // Asajj Ventress — If you control 5 or more resources.
    case "LOF_017": // Darth Revan — If you control 5 or more resources.
    case "TWI_018": // Quinlan Vos — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "JTL_018": // Kazuda Xiono — If you control 4 or more resources.
      return p.resources.length >= 4;
    case "JTL_004": // Rose Tico — If you control 5 or more resources.
    case "JTL_005": // Admiral Piett — If you control 5 or more resources.
    case "JTL_010": // Captain Phasma — If you control 5 or more resources.
    case "LOF_005": // Morgan Elsbeth — If you control 5 or more resources.
    case "LOF_014": // Grand Inquisitor — If you control 5 or more resources.
    case "IBH_001": // Leia Organa — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "LOF_015": // Cal Kestis — If you control 4 or more resources.
      return p.resources.length >= 4;
    case "LOF_009": // Darth Maul — If you control 6 or more resources.
    case "LOF_016": // Qui-Gon Jinn — If you control 6 or more resources.
    case "IBH_053": // Darth Vader — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "LOF_012": // Rey — If you control 7 or more resources.
      return p.resources.length >= 7;
    case "HMW_013": // Cham Syndulla (Hammer of Ryloth) — If you control 6 or more resources.
    case "HMW_005": // Jar Jar Binks — If you control 6 or more resources.
    case "HMW_007": // Darth Vader (Might of the Empire) — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "HMW_008": // General Grievous (Separatist Warlord) — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "HMW_018": // The Warrior (Deft Duelist) — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "HMW_002": // Maz Kanata (Eclectic Pirate Queen) — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "HMW_006": // Omega (Close Your Eyes and Focus) — If you control 5 or more resources.
    case "HMW_012": // Poggle the Lesser (Let the Executions Begin) — If you control 5 or more resources.
    case "HMW_015": // Bossk (Cruel Hunter) — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "HMW_017": // Osha (Haunted By Her Past) — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "HMW_016": // Maul (Old Master) — If you control 7 or more resources.
      return p.resources.length >= 7;
    case "HMW_014": // Wicket (Few Greater Battles to Fight) — If you control 4 or more resources.
      // Same number as his printed deploy cost, so the gate looks identical today — but it is a
      // CONDITION, not a payment, and so stays at 4 no matter what modifies his cost.
      return p.resources.length >= 4;
    case "HMW_004": // Grand Moff Tarkin — If you control 9 or more resources.
      return p.resources.length >= 9;
    case "LAW_004": // Aurra Sing — If you control 7 or more resources.
    case "TS26_01": // Count Dooku (Offering Aid) — If you control 7 or more resources.
    case "TS26_03": // Maul (Collective Ambition) — If you control 7 or more resources.
      return p.resources.length >= 7;
    case "LAW_001": // Saw Gerrera — If you control 6 or more resources.
    case "LAW_006": // Vel Sartha — If you control 6 or more resources.
    case "SEC_003": // Lama Su — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "SEC_008": // Bail Organa — "Action [Exhaust, discard 2 cards from your hand]: If you control 4
                    // or more resources, deploy this leader." See deployLeader for the cost.
      return p.resources.length >= 4;
    case "LAW_018": // Lando Calrissian — If you control 6 or more resources.
    case "SEC_016": // Padmé Amidala (What Do You Have to Hide?) — If you control 6 or more resources.
    case "SEC_018": // DJ (Need a Lift?) — If you control 6 or more resources.
    case "TS26_04": // Padmé Amidala (Follow My Lead) — If you control 6 or more resources.
    case "TS26_06": // Rex (No Other Option) — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "LAW_016": // The Client — If you control 5 or more resources.
    case "LAW_005": // Jyn Erso — If you control 5 or more resources.
    case "LAW_007": // Boba Fett (Krayt's Claw Commander) — If you control 5 or more resources.
    case "LAW_014": // Enfys Nest (Until We Can Go No Higher) — If you control 5 or more resources.
    case "LAW_009": // Hera Syndulla (Not Fighting Alone) — If you control 5 or more resources.
    case "LAW_017": // Han Solo (I Got a Really Good Feeling) — If you control 5 or more resources.
    case "SEC_002": // Jabba the Hutt (Wonderful Human Being) — If you control 5 or more resources.
    case "SEC_013": // Luthen Rael — If you control 5 or more resources.
    case "SEC_017": // Sabé — If you control 5 or more resources.
    case "TS26_02": // Anakin Skywalker (Protect Her At All Costs) — If you control 5 or more resources.
    case "TS26_07": // Asajj Ventress (Ambitious Apprentice) — If you control 5 or more resources.
    case "TS26_08": // Ahsoka Tano (I Have an Idea) — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "LAW_012": // Sebulba — If you control 4 or more resources.
      return p.resources.length >= 4;
    case "JTL_014": // Admiral Trench — Action [3 resources, Exhaust]: If you control 6 or more resources.
      return p.resources.length >= 6;
    case "SHD_014": // Cad Bane — If you control 6 or more resources.
    case "SHD_018": // The Mandalorian — If you control 6 or more resources.
      return p.resources.length >= 6;
    case "LOF_007": // Avar Kriss — If resources + times Used the Force this phase >= 9.
      return p.resources.length + game.roundState.forceUsedThisPhase >= 9;
    case "TWI_001": // Nala Se — If you control 4 or more resources.
    case "TWI_014": // Asajj Ventress — If you control 4 or more resources.
      return p.resources.length >= 4;
    case "IC27_002": // Rey (In Balance) — If you control 5 or more resources.
    case "IC27_003": // Kylo Ren (Supreme Leader) — If you control 5 or more resources.
    case "IC27_005": // Darth Maul (Mechanism of Menace) — If you control 5 or more resources.
    case "SOR_015": // Boba Fett — If you control 5 or more resources.
    case "SHD_015": // Doctor Aphra — If you control 5 or more resources.
    case "TWI_006": // Wat Tambor — If you control 5 or more resources.
    case "TWI_016": // Jango Fett — If you control 5 or more resources.
      return p.resources.length >= 5;
    case "SOR_008": // Hera Syndulla — If you control 6 or more resources.
    case "IC27_004": // Mace Windu (Here With Backup) — If you control 6 or more resources.
    case "IC27_006": // Luke Skywalker (I Have to Face Him) — If you control 6 or more resources.
    case "IC27_007": // Asajj Ventress (Bald and Beautiful) — If you control 6 or more resources.
    case "IC27_008": // Princess Leia (On a Diplomatic Mission) — If you control 6 or more resources.
    case "SHD_001": // Gar Saxon — If you control 6 or more resources.
    case "TWI_002": // Nute Gunray — If you control 6 or more resources.
      return p.resources.length >= 6;
    default:
      return null;
  }
}
