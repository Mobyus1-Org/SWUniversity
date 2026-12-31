import { NameBlanked, NamedCostTax, PlayBlockedByName } from "@/server/engine/named-cards";
import { ACTED_THIS_PHASE } from "@/server/engine/core-functions";
import type { AbilityOptionPending } from "@/server/engine/pending-resolution";
import type { GameState } from "@/lib/engine/game";
import type { PlayerId, Resource, Unit as UnitInterface } from "@/lib/engine/core-models";
import { CardAspects, CardCost, CardHasWhenDefeated, CardHp, CardIsUnique, CardSubtitle, CardTitle, CardType } from "@/server/engine/card-db/generated";
import { UpgradeEligibleTargets, PilotingEligibleVehicles, IsPilotUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { ExploitAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/exploit";
import { PilotingCost } from "@/server/engine/card-db/keyword-dictionaries.ts/piloting";
import { Unit } from "@/server/engine/unit";
import { UsableCreditTokens, INDIRECT_DEALT_THIS_PHASE, LeaderAbilitiesIgnored, LeaderSideAspects, LeaderSideTraits, LeaderSideTitle, TraitContains, UnitTitle, UnitTraits, WithAmbientGame, IsLeaderUnit } from "@/server/engine/core-functions";
import { HasFortify } from "@/server/engine/card-db/keyword-dictionaries.ts/fortify";
import { SmuggleCost, SmuggleAspects } from "@/server/engine/card-db/keyword-dictionaries.ts/smuggle";
import { SharesKeyword } from "@/server/engine/card-db/keyword-dictionaries.ts/all-keywords";

/**
 * Everything the player can put toward a cost: ready resources plus Credit tokens.
 *
 * Credits are not resources (CR 375), but they read "While paying resources, you may
 * defeat this token. If you do, pay 1 less" — so a cost is affordable when ready
 * resources and Credits together cover it. Every affordability guard uses this.
 */
export function spendableFor(game: GameState, player: PlayerId): number {
  const p = player === 1 ? game.player1 : game.player2;
  return p.resources.filter(r => r.ready).length + UsableCreditTokens(game, player);
}

/**
 * The aspect penalty for playing `cardId`: +2 per aspect icon the player's base + leader do not
 * cover. This is THE definition — both the playability check and the actual payment path use it.
 */
// Leaders that waive the aspect penalty on cards you play matching a trait. The waiver is
// printed on both the undeployed and deployed sides, so it keys on the controller's leader
// cardId regardless of deploy state.
//   SOR_008 Hera Syndulla — "Ignore the aspect penalty on SPECTRE cards you play."
//   TWI_001 Nala Se — "Ignore the aspect penalty on Clone units you play."
const LEADER_ASPECT_WAIVERS: Record<
  string,
  // `trait` matches by trait; `fortifyUpgrade` matches upgrades with the Fortify KEYWORD instead.
  // `aspect` matches cards with that aspect; `minUnits` needs that many units under your control;
  // `notPiloting` excludes a unit played as a Pilot upgrade.
  { trait?: string; fortifyUpgrade?: boolean; unitOnly?: boolean; excludeAspect?: string;
    aspect?: string; minUnits?: number; notPiloting?: boolean }
> = {
  SOR_008: { trait: "Spectre" },
  TWI_001: { trait: "Clone", unitOnly: true },
  //   SEC_009 Mon Mothma — "Ignore the aspect penalties on non-Villainy Official units you play."
  //   Printed on both her leader and her deployed side, which this table gives for free: it is
  //   keyed on the leader's cardId regardless of deploy state.
  SEC_009: { trait: "Official", unitOnly: true, excludeAspect: "Villainy" },
  //   HMW_004 Grand Moff Tarkin — "Ignore the aspect penalties on upgrades with Fortify you play."
  //   Also printed on his deployed side (The Death Star). Keyed on the keyword, not the
  //   "Fortification" trait: HMW_206 The Tarkin Doctrine has Fortify with the trait "Law".
  HMW_004: { fortifyUpgrade: true },
  //   LAW_009 Hera Syndulla — "While you control 2 or more units, ignore the aspect penalties on
  //   Heroism units you play." Both sides. A unit played with Piloting is played as an upgrade.
  LAW_009: { aspect: "Heroism", unitOnly: true, minUnits: 2, notPiloting: true },
};

/**
 * Whether `player`'s leader still has its abilities: in the leader zone that is the leader-wide
 * effect (TWI_255 Brain Invaders); deployed, it is whatever strips the unit's abilities.
 */
function leaderAbilitiesActive(game: GameState, player: PlayerId): boolean {
  const p = player === 1 ? game.player1 : game.player2;
  if (!p.leader.deployed) return !LeaderAbilitiesIgnored();
  const unit = [...p.groundArena, ...p.spaceArena].find(u => u.playId === p.leader.deployedPlayId);
  return unit ? !Unit.FromInterface(unit).LostAbilities() : !LeaderAbilitiesIgnored();
}

function leaderWaivesAspectPenalty(game: GameState, player: PlayerId, cardId: string, asPilot: boolean): boolean {
  const p = player === 1 ? game.player1 : game.player2;
  const waiver = LEADER_ASPECT_WAIVERS[p.leader.cardId];
  if (!waiver) return false;
  if (!leaderAbilitiesActive(game, player)) return false;
  if (waiver.unitOnly && CardType(cardId) !== "Unit") return false;
  if (waiver.notPiloting && asPilot) return false;
  if (waiver.minUnits !== undefined && p.groundArena.length + p.spaceArena.length < waiver.minUnits) return false;
  if (waiver.aspect !== undefined) return CardAspects(cardId).includes(waiver.aspect);
  if (waiver.excludeAspect && CardAspects(cardId)?.includes(waiver.excludeAspect)) return false;
  if (waiver.fortifyUpgrade) return CardType(cardId) === "Upgrade" && HasFortify(cardId);
  return waiver.trait !== undefined && TraitContains(cardId, waiver.trait, player);
}

// Units that ignore ONE of their own aspects' penalty while you control a named partner. Only that
// aspect's icons are dropped — any other uncovered icon still costs 2.
//   SHD_046 Rey — "While playing this unit, ignore her Heroism aspect penalty if you control Kylo Ren."
//   SHD_141 Kylo Ren — "While playing this unit, ignore his Villainy aspect penalty if you control Rey."
const PARTNER_ASPECT_WAIVERS: Record<string, { aspect: string; partnerTitle: string }> = {
  SHD_046: { aspect: "Heroism", partnerTitle: "Kylo Ren" },
  SHD_141: { aspect: "Villainy", partnerTitle: "Rey" },
};

/**
 * True when `player` controls a card titled `title`: their leader (deployed or not), a unit, or an
 * upgrade on one of their units. The GameState-parameter twin of PlayerControlsCardWithTitle.
 */
function controlsCardWithTitle(game: GameState, player: PlayerId, title: string): boolean {
  const p = player === 1 ? game.player1 : game.player2;
  const units = [...p.groundArena, ...p.spaceArena];
  // The leader zone counts only while undeployed — a deployed leader is one of `units`, under the
  // name its unit side shows (HMW_004 is The Death Star once deployed).
  return (!p.leader.deployed && LeaderSideTitle(p.leader.cardId, !!p.leader.flipped) === title)
    || units.some(u => UnitTitle(u) === title || (u.upgrades ?? []).some(up => CardTitle(up.cardId) === title));
}

export function aspectPenalty(game: GameState, player: PlayerId, cardId: string, opts: { asPilot?: boolean } = {}): number {
  // ASH_212 Peli Motto — "Ignore the aspect penalties of the first non-unit card you play each phase."
  if (CardType(cardId) !== "Unit" && CardType(cardId) !== "Leader"
      && !game.roundState.cardsPlayedThisPhase.some(c => c.fromPlayer === player && CardType(c.cardId) !== "Unit")
      && (player === 1 ? [...game.player1.groundArena, ...game.player1.spaceArena] : [...game.player2.groundArena, ...game.player2.spaceArena])
        .some(u => u.cardId === "ASH_212" && !Unit.FromInterface(u).LostAbilities())) return 0;
  // Leader waivers (Hera / Nala Se): matching trait → no aspect penalty.
  if (leaderWaivesAspectPenalty(game, player, cardId, !!opts.asPilot)) return 0;

  // SHD_198 Omega — "Ignore the aspect penalty on the FIRST Clone unit you play each round."
  // The marker is consumed by completePlayCard, not here: this function is also called to REPORT
  // a cost, and consuming it on a report would spend the waiver on a card never actually played.
  if (omegaWaivesAspectPenalty(game, player, cardId)) return 0;

  // IC27_078 Anakin Skywalker — "While this unit is in your discard pile, ignore the aspect
  // penalties on cards you play named Darth Vader." Any Vader printing, however it is played.
  if (CardTitle(cardId) === "Darth Vader"
      && (player === 1 ? game.player1 : game.player2).discard.some(d => d.cardId === "IC27_078")) return 0;

  const partner = PARTNER_ASPECT_WAIVERS[cardId];
  if (partner && controlsCardWithTitle(game, player, partner.partnerTitle)) {
    return aspectPenaltyForAspects(game, player, CardAspects(cardId).filter(a => a !== partner.aspect));
  }

  return aspectPenaltyForAspects(game, player, CardAspects(cardId));
}

/**
 * What `cardId` costs when the ability playing it "ignores its <aspect> aspect penalties"
 * (HMW_017 Osha, for Villainy).
 *
 * Only the pips of that one aspect are forgiven: the remaining pips are re-priced from scratch, so
 * they get first claim on whatever the base and leader provide. A Vigilance+Villainy card under a
 * leader that covers neither still pays 2 for the Vigilance. The waiver is clamped at 0 so a card
 * whose penalty was already waived outright (a leader waiver, Omega) cannot come out cheaper than
 * its printed cost.
 */
export function costIgnoringAspectPenalties(
  game: GameState,
  player: PlayerId,
  cardId: string,
  ignoredAspect: string,
): number {
  const remaining = aspectPenaltyForAspects(
    game, player, CardAspects(cardId).filter(a => a !== ignoredAspect),
  );
  const waived = Math.max(0, aspectPenalty(game, player, cardId) - remaining);
  return Math.max(0, playCost(game, player, cardId) - waived);
}

/**
 * Upgrades whose aspect penalty is ignored only when played ON a particular host. The discount
 * depends on the attach target, so it can't live in aspectPenalty(): payment for these is deferred
 * to the upgrade-target step (see HostDependentUpgradeCost).
 *   SHD_126 The Darksaber — "While playing this upgrade on a Mandalorian unit, ignore its aspect
 *     penalty." Any Mandalorian host, either side.
 *   TWI_034 General Grievous — "Ignore the aspect penalty on each Lightsaber upgrade you play on
 *     this unit." Only YOUR Grievous — "you" is his controller.
 */
export function HostWaivesUpgradeAspectPenalty(player: PlayerId, upgradeCardId: string, host: UnitInterface): boolean {
  if (upgradeCardId === "SHD_126") {
    return TraitContains(host.cardId, "Mandalorian", host.controller, host.playId);
  }
  if (host.cardId === "TWI_034") {
    return host.controller === player
      && !Unit.FromInterface(host).LostAbilities()
      && TraitContains(upgradeCardId, "Lightsaber", player);
  }
  return false;
}

/**
 * For an upgrade whose cost depends on its host: the full cost, the cost on a waiving host, and
 * which eligible hosts waive. Null when no eligible host would change the cost — the upgrade then
 * pays up front like any other card.
 */
export function HostDependentUpgradeCost(
  game: GameState,
  player: PlayerId,
  cardId: string,
): { full: number; waived: number; waivedHostPlayIds: string[] } | null {
  if (CardType(cardId) !== "Upgrade") return null;
  // ASH_075 Pit Droid Team — "The first upgrade you play on another friendly unit each phase costs 1 less."
  const own075 = player === 1 ? [...game.player1.groundArena, ...game.player1.spaceArena] : [...game.player2.groundArena, ...game.player2.spaceArena];
  if (own075.some(u => u.cardId === "ASH_075" && !Unit.FromInterface(u).LostAbilities())
      && !game.currentEffects.some(e => e.cardId === "ASH_075_used" && e.affectedPlayer === player)) {
    const droids = own075.filter(u => u.cardId === "ASH_075");
    const eligible = UpgradeEligibleTargets(cardId, game, player)
      .filter(id => own075.some(u => u.playId === id) && (droids.length > 1 || id !== droids[0].playId));
    const full = playCost(game, player, cardId);
    if (eligible.length > 0 && full > 0) return { full, waived: full - 1, waivedHostPlayIds: eligible };
  }
  // TWI_236 Grievous's Wheel Bike — "While playing this upgrade on General Grievous, it costs 2
  // resources less to play." A host-dependent discount rather than a waived penalty.
  if (cardId === "TWI_236") {
    const all236 = [...game.player1.groundArena, ...game.player1.spaceArena, ...game.player2.groundArena, ...game.player2.spaceArena];
    const grievous236 = UpgradeEligibleTargets(cardId, game, player)
      .filter(id => { const h = all236.find(u => u.playId === id); return !!h && UnitTitle(h) === "General Grievous"; });
    if (grievous236.length === 0) return null;
    const full236 = playCost(game, player, cardId);
    return { full: full236, waived: Math.max(0, full236 - 2), waivedHostPlayIds: grievous236 };
  }
  // LAW_129 Mastery — "This upgrade costs 1 resource less to play on a unique unit." Host-dependent, like
  // the Wheel Bike: only a unique host waives the 1.
  if (cardId === "LAW_129") {
    const all129 = [...game.player1.groundArena, ...game.player1.spaceArena, ...game.player2.groundArena, ...game.player2.spaceArena];
    const unique129 = UpgradeEligibleTargets(cardId, game, player)
      .filter(id => { const h = all129.find(u => u.playId === id); return !!h && CardIsUnique(h.cardId); });
    if (unique129.length === 0) return null;
    const full129 = playCost(game, player, cardId);
    return { full: full129, waived: Math.max(0, full129 - 1), waivedHostPlayIds: unique129 };
  }
  const penalty = aspectPenalty(game, player, cardId);
  if (penalty === 0) return null;
  const units = [...game.player1.groundArena, ...game.player1.spaceArena, ...game.player2.groundArena, ...game.player2.spaceArena];
  const waivedHostPlayIds = UpgradeEligibleTargets(cardId, game, player).filter(id => {
    const host = units.find(u => u.playId === id);
    return !!host && HostWaivesUpgradeAspectPenalty(player, cardId, host);
  });
  if (waivedHostPlayIds.length === 0) return null;
  const full = playCost(game, player, cardId);
  return { full, waived: Math.max(0, full - penalty), waivedHostPlayIds };
}

/**
 * The discard-pile card `playId` that `player` could be playing: one in their own pile, or — when a
 * grant says so (JTL_221 Stolen AT-Hauler: "from its owner's discard pile") — in the other
 * player's pile.
 */
export function DiscardCardFor(game: GameState, player: PlayerId, playId: string) {
  const own = (player === 1 ? game.player1 : game.player2).discard.find(c => c.playId === playId);
  if (own) return own;
  const grant = game.roundState.discardPlayGrants.find(g => g.player === player && g.playId === playId);
  if (!grant?.fromOwnerDiscard) return undefined;
  return (player === 1 ? game.player2 : game.player1).discard.find(c => c.playId === playId);
}

/**
 * Whether `player` may play the card `playId` from THEIR OWN discard pile right now — its
 * permission and condition, not its cost — and whether that play is free. Two sources:
 *   - a per-phase grant (roundState.discardPlayGrants): SHD_053 Second Chance, SHD_115 Cobb Vanth;
 *   - an Action printed on the discard card itself (registered in DiscardHostsAction) whose
 *     condition holds.
 * Pure over GameState, so the client asks it too (the discard pile's Play button).
 */
export function DiscardPlayPermission(game: GameState, player: PlayerId, playId: string): { free: boolean; discount?: number; ignoreAspect?: boolean } | null {
  const card = DiscardCardFor(game, player, playId);
  if (!card) return null;
  const grant = game.roundState.discardPlayGrants.find(g => g.player === player && g.playId === playId);
  if (grant) return { free: grant.free, ...(grant.discount ? { discount: grant.discount } : {}), ...(grant.ignoreAspect ? { ignoreAspect: true } : {}) };
  switch (card.cardId) {
    case "SHD_038": // Brutal Traditions — "Action: If an enemy unit was defeated this phase, play
                    // this upgrade from your discard pile (paying its cost)."
      return game.roundState.cardsLeftPlayThisPhase.some(e =>
        e.fromPlayer !== player && (e.reason === "defeated" || e.reason === "token-defeated"))
        ? { free: false } : null;
    case "LAW_200": // Salvaged Blaster — the same condition.
    case "SHD_135": // Kylo's TIE Silencer — "Action: If this unit was discarded from your hand or
                    // deck this phase, play it from your discard pile (paying its cost)." Keyed on
                    // THIS copy's discard playId, so a copy defeated from play never qualifies.
      return game.roundState.cardsDiscardedThisPhase.some(e => e.player === player && e.playId === playId)
        ? { free: false } : null;
    default:
      return null;
  }
}

/** What playing `cardId` from the discard under `permission` costs: nothing if free, else the
 * normal cost less any granted discount (HMW_122 Boga), never below 0. */
export function DiscardPlayCost(game: GameState, player: PlayerId, cardId: string, permission: { free: boolean; discount?: number; ignoreAspect?: boolean }): number {
  if (permission.free) return 0;
  const waived = permission.ignoreAspect ? aspectPenalty(game, player, cardId) : 0;
  return Math.max(0, playCost(game, player, cardId) - (permission.discount ?? 0) - waived);
}

/** The cards `player` could play from their discard pile right now: permitted, affordable, and
 * (for an upgrade) with somewhere to attach. */
export function DiscardPlayableCards(game: GameState, player: PlayerId): { playId: string; cardId: string; cost: number }[] {
  return WithAmbientGame(game, () => discardPlayableCards(game, player));
}

function discardPlayableCards(game: GameState, player: PlayerId): { playId: string; cardId: string; cost: number }[] {
  const p = player === 1 ? game.player1 : game.player2;
  const other = player === 1 ? game.player2 : game.player1;
  // The other player's pile only ever offers cards a grant opened up to this player.
  const granted = other.discard.filter(c => game.roundState.discardPlayGrants.some(g => g.player === player && g.playId === c.playId && g.fromOwnerDiscard));
  return [...p.discard, ...granted].flatMap(c => {
    if (playDiscardBlocker(game, player, c.playId) !== null) return [];
    const permission = DiscardPlayPermission(game, player, c.playId)!;
    return [{ playId: c.playId, cardId: c.cardId, cost: DiscardPlayCost(game, player, c.cardId, permission) }];
  });
}

/** Why `player` can't play that discard-pile card now, or null when they can. */
export function playDiscardBlocker(game: GameState, player: PlayerId, playId: string): string | null {
  return WithAmbientGame(game, () => {
    const card = [...game.player1.discard, ...game.player2.discard].find(c => c.playId === playId);
    if (!card) return "That card is not in a discard pile.";
    if (regionalGovernorBlocks(game, player, card.cardId)) return `${CardTitle(card.cardId)} can't be played.`;
    const permission = DiscardPlayPermission(game, player, playId);
    if (!permission) return `${CardTitle(card.cardId)}: its condition is not met.`;
    if (spendableFor(game, player) < DiscardPlayCost(game, player, card.cardId, permission))
      return `Not enough resources to play ${CardTitle(card.cardId)}.`;
    if (CardType(card.cardId) === "Upgrade" && UpgradeEligibleTargets(card.cardId, game, player).length === 0)
      return `${CardTitle(card.cardId)} has nothing to attach to.`;
    return null;
  });
}

/**
 * True while Omega's once-per-round waiver would apply to `cardId`: a Clone UNIT, a live Omega on
 * the board, and the waiver not yet spent this round.
 */
export function omegaWaivesAspectPenalty(game: GameState, player: PlayerId, cardId: string): boolean {
  if (CardType(cardId) !== "Unit") return false;
  if (!TraitContains(cardId, "Clone", player)) return false;
  const p = player === 1 ? game.player1 : game.player2;
  const hasOmega = [...p.groundArena, ...p.spaceArena].some(u => u.cardId === "SHD_198" && !Unit.FromInterface(u).LostAbilities());
  if (!hasOmega) return false;
  return !game.currentEffects.some(
    e => e.cardId === "SHD_198_usedThisRound" && e.affectedPlayer === player,
  );
}



function delMeekoEventTax(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Event") return 0;
  const oppState = player === 1 ? game.player2 : game.player1;
  const oppUnits = [...oppState.groundArena, ...oppState.spaceArena];
  return oppUnits.some(u => u.cardId === "SOR_034" && !Unit.FromInterface(u).LostAbilities()) ? 1 : 0;
}

// IC27_043 Raddus — "While this unit is exhausted, cards your opponents play cost 3 resources more."
// Every card type and every way of playing it (hand, discard, Smuggle, Piloting); a leader is
// deployed, never played. Each exhausted Raddus taxes separately.
export function raddusTax(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) === "Leader") return 0;
  const opp = player === 1 ? game.player2 : game.player1;
  return [...opp.groundArena, ...opp.spaceArena]
    .filter(u => u.cardId === "IC27_043" && !u.ready && !Unit.FromInterface(u).LostAbilities())
    .length * 3;
}

// SOR_061 / LOF_058 Guardian of the Whills: first upgrade played on this unit each round costs 1 less.
function guardianOfTheWhillsDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Upgrade") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const eligibleTargets = UpgradeEligibleTargets(cardId, game, player);
  const hasEligibleGuardian = [...p.groundArena, ...p.spaceArena].some(u => {
    if (u.cardId !== "SOR_061" && u.cardId !== "LOF_058") return false;
    if (Unit.FromInterface(u).LostAbilities()) return false;
    if (game.currentEffects.some(e => e.cardId === "SOR_061_firstUpgradeUsed" && e.targetPlayId === u.playId && e.affectedPlayer === player)) return false;
    return eligibleTargets.includes(u.playId);
  });
  return hasEligibleGuardian ? 1 : 0;
}

// ASH_262 Faith in the Empire (Imperial) / ASH_263 The Way of the Mand'alor (Mandalorian):
// this upgrade costs 1 less to play on a unit with the matching trait. Effective cost is computed
// before the target is chosen, so — like Guardian of the Whills — any eligible qualifying target
// grants the discount.
function traitAttachUpgradeDiscount(game: GameState, player: PlayerId, cardId: string): number {
  const trait = cardId === "ASH_262" ? "Imperial" : cardId === "ASH_263" ? "Mandalorian" : null;
  if (!trait) return 0;
  const eligible = UpgradeEligibleTargets(cardId, game, player);
  const allUnits = [
    ...game.player1.groundArena, ...game.player1.spaceArena,
    ...game.player2.groundArena, ...game.player2.spaceArena,
  ];
  const hasQualifying = allUnits.some(u => eligible.includes(u.playId) && UnitTraits(u).includes(trait));
  return hasQualifying ? 1 : 0;
}

// SOR_181 Jabba the Hutt: each TRICK event costs 1 less.
function jabbaTheTrickDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Event" || !TraitContains(cardId, "Trick", player)) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const hasJabba = [...p.groundArena, ...p.spaceArena].some(
    u => u.cardId === "SOR_181" && !Unit.FromInterface(u).LostAbilities(),
  );
  return hasJabba ? 1 : 0;
}

// SOR_139 Force Choke: costs 1 less if you control a Force unit.
function forceChokeDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "SOR_139") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const hasForceUnit = [...p.groundArena, ...p.spaceArena].some(
    u => UnitTraits(u).includes("Force") && !Unit.FromInterface(u).LostAbilities(),
  );
  return hasForceUnit ? 1 : 0;
}

// SHD_182 Bravado: "If you've defeated an enemy unit this phase, this event costs 2 resources less
// to play." Keyed on who DEFEATED it (the ledger's defeatedBy), not merely that an enemy unit left
// play — an opponent defeating their own unit doesn't count.
function bravadoDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "SHD_182") return 0;
  const defeatedOne = game.roundState.cardsLeftPlayThisPhase.some(e =>
    (e.reason === "defeated" || e.reason === "token-defeated") && e.fromPlayer !== player && e.defeatedBy === player);
  return defeatedOne ? 2 : 0;
}

// LOF_056 Size Matters Not: this upgrade costs 1 less to play if you control a Force unit.
function sizeMattersNotDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "LOF_056") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const hasForceUnit = [...p.groundArena, ...p.spaceArena].some(
    u => UnitTraits(u).includes("Force") && !Unit.FromInterface(u).LostAbilities(),
  );
  return hasForceUnit ? 1 : 0;
}

// SOR_056 Bendu: next non-Heroism non-Villainy card costs 2 less (consumed on use).
function benduDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardAspects(cardId).includes("Heroism") || CardAspects(cardId).includes("Villainy")) return 0;
  return game.currentEffects.some(e => e.cardId === "SOR_056" && e.affectedPlayer === player) ? 2 : 0;
}

// SEC_110 GNK Power Droid: next unit costs 1 less (consumed when a unit is played).
function gnkPowerDroidDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;
  return game.currentEffects.some(e => e.cardId === "SEC_110" && e.affectedPlayer === player) ? 1 : 0;
}

// JTL_008 Wedge Antilles (deployed/piloting) On Attack: the NEXT Pilot card you play this phase
// costs 1 less — including Piloting costs, so this is subtracted in pilotPlayCost too. Consumed
// on the next Pilot-trait play (unit in completePlayCard, pilot upgrade at attach).
function wedgeNextPilotDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (!TraitContains(cardId, "Pilot", player)) return 0;
  return game.currentEffects.some(e => e.cardId === "JTL_008_next_pilot" && e.affectedPlayer === player) ? 1 : 0;
}

// LOF_005 Morgan Elsbeth (deployed) On Attack: the NEXT unit you play this phase costs 1 less if it
// shares a keyword with a friendly unit. The effect is consumed in completePlayCard on the next unit.
function morganNextUnitDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;
  if (!game.currentEffects.some(e => e.cardId === "LOF_005" && e.affectedPlayer === player)) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const friendly = [...p.groundArena, ...p.spaceArena];
  const shares = friendly.some(u => SharesKeyword(cardId, u.cardId, {}, { player, playId: u.playId }));
  return shares ? 1 : 0;
}

// TWI_246 Tranquility: "each of the NEXT 3 Republic cards you play this phase costs 1 resource
// less." Charged rather than one-shot — the effect's `value` is how many discounts are left, and
// completePlayCard spends one per Republic card played.
function tranquilityRepublicDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (!TraitContains(cardId, "Republic", player)) return 0;
  const effect = game.currentEffects.find(e => e.cardId === "TWI_246" && e.affectedPlayer === player);
  return (effect?.value ?? 0) > 0 ? 1 : 0;
}

/**
 * SOR_246 You're My Only Hope — what the revealed top card costs to play: 5 less, or nothing at all
 * once your base is down to 5 or fewer remaining HP.
 *
 * The card says "you MAY play it for free instead", but free is never worse than paying, so the
 * better branch is taken automatically rather than asking a question with one sensible answer.
 */
export function onlyHopeCost(game: GameState, player: PlayerId, cardId: string): number {
  const base = player === 1 ? game.player1.base : game.player2.base;
  const remainingHp = (CardHp(base.cardId) || 30) - base.damage;
  if (remainingHp <= 5) return 0;
  return Math.max(0, playCost(game, player, cardId) - 5);
}

// LAW_058 Honor-Bound Partisan: "When Defeated: The next unit you play this phase costs 1 resource
// less." Consumed in completePlayCard by the next unit played.
function honorBoundPartisanDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;
  return game.currentEffects.some(e => e.cardId === "LAW_058" && e.affectedPlayer === player) ? 1 : 0;
}

/**
 * "The NEXT unit you play this phase costs N less", with N carried on the effect's `value`:
 *   ASH_027 Enoch — 1 per 2 damage he dealt to your base;
 *   SHD_006 Jabba the Hutt — the Bounty he grants, collected (1, or 2 from his deployed side);
 *   HMW_130 Emerie Karr — 1, when her When Played damaged a unit you control.
 * Several stack onto the same next unit, and completePlayCard spends them all.
 */
export const VALUED_NEXT_UNIT_DISCOUNTS = new Set(["ASH_027", "SHD_006_next_unit", "HMW_130"]);

function valuedNextUnitDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;
  return game.currentEffects
    .filter(e => VALUED_NEXT_UNIT_DISCOUNTS.has(e.cardId) && e.affectedPlayer === player)
    .reduce((sum, e) => sum + (e.value ?? 0), 0);
}

// ASH_237 Mouse Droid: the NEXT Imperial unit you play this phase costs 1 resource less. The
// effect is consumed in completePlayCard once an Imperial unit is played.
function imperialNextUnitDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit" || !TraitContains(cardId, "Imperial", player)) return 0;
  return game.currentEffects.some(e => e.cardId === "ASH_237" && e.affectedPlayer === player) ? 1 : 0;
}

/**
 * "The next CARD you play this phase costs N resources less" (IC27_149 The Invisible Hand,
 * IC27_145 Poggle the Lesser). Any card type, Pilot upgrades included. Each source leaves its own
 * effect with N in `value`, so two pending discounts stack onto the same next card; completePlayCard
 * (and the Pilot attach) spends them all.
 */
export const NEXT_CARD_DISCOUNT = "next-card-discount";

export function ArmNextCardDiscount(game: GameState, player: PlayerId, amount: number, sourceCardId: string, log: string[]): void {
  game.currentEffects.push({ cardId: NEXT_CARD_DISCOUNT, duration: "Phase", affectedPlayer: player, value: amount });
  log.push(`${CardTitle(sourceCardId)}: the next card you play this phase costs ${amount} resource${amount > 1 ? "s" : ""} less.`);
}

// IC27_149 The Invisible Hand — "When Played/When Defeated: The next card you play this phase costs
// 9 resources less."
export function ArmInvisibleHandDiscount(game: GameState, player: PlayerId, log: string[]): void {
  ArmNextCardDiscount(game, player, 9, "IC27_149", log);
}

/**
 * "The next EVENT you play this phase costs N resources less" (TS26_06 Rex, both sides). Each
 * source leaves its own effect with N in `value`, so two pending discounts stack onto the same next
 * event; completePlayCard spends them all on it.
 */
export const NEXT_EVENT_DISCOUNT = "next-event-discount";

export function ArmNextEventDiscount(game: GameState, player: PlayerId, amount: number, sourceCardId: string, log: string[]): void {
  game.currentEffects.push({ cardId: NEXT_EVENT_DISCOUNT, duration: "Phase", affectedPlayer: player, value: amount });
  log.push(`${CardTitle(sourceCardId)}: the next event you play this phase costs ${amount} resource${amount > 1 ? "s" : ""} less.`);
}

function nextEventDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Event") return 0;
  return game.currentEffects
    .filter(e => e.cardId === NEXT_EVENT_DISCOUNT && e.affectedPlayer === player)
    .reduce((sum, e) => sum + (e.value ?? 0), 0);
}

export function nextCardDiscount(game: GameState, player: PlayerId, cardId: string): number {
  // A leader is deployed, never played — and deployLeader reads playCost as its threshold.
  if (CardType(cardId) === "Leader") return 0;
  return game.currentEffects
    .filter(e => e.cardId === NEXT_CARD_DISCOUNT && e.affectedPlayer === player)
    .reduce((sum, e) => sum + (e.value ?? 0), 0);
}

// IC27_022 Moff Gideon: "If a friendly unit was defeated this phase, this unit costs 2 resources
// less to play." Tokens count — a defeated token unit is still a unit.
function moffGideonDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "IC27_022") return 0;
  return game.roundState.cardsLeftPlayThisPhase.some(d =>
    d.fromPlayer === player && (d.reason === "defeated" || d.reason === "token-defeated")) ? 2 : 0;
}

// JTL_005 Admiral Piett (deployed): each Capital Ship unit you play costs 2 resources less.
function piettCapitalShipDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit" || !TraitContains(cardId, "Capital Ship", player)) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  if (p.leader.cardId !== "JTL_005" || !p.leader.deployed) return 0;
  const deployedUnit = [...p.groundArena, ...p.spaceArena].find(u => u.playId === p.leader.deployedPlayId);
  if (deployedUnit && Unit.FromInterface(deployedUnit).LostAbilities()) return 0;
  return 2;
}

// HMW_260 Queen Amidala (Retaking Theed): "If you control an upgraded base, this unit costs 2
// resources less to play." Any upgrade counts — a token Shield on the base included.
function queenAmidalaTheedDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "HMW_260") return 0;
  const base = player === 1 ? game.player1.base : game.player2.base;
  return (base.upgrades ?? []).length > 0 ? 2 : 0;
}

// SHD_117 Reputable Hunter: "If an enemy unit has a Bounty, this unit costs 1 resource less to
// play." Enemy = the opponent of the player playing it, so a Bounty on one of your own units
// (or one you put there yourself, e.g. Wanted) does not discount it.
function reputableHunterDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "SHD_117") return 0;
  const opp = player === 1 ? game.player2 : game.player1;
  const hasBounty = [...opp.groundArena, ...opp.spaceArena]
    .some(u => Unit.FromInterface(u).HasBounty());
  return hasBounty ? 1 : 0;
}

// SHD_091 Jabba's Rancor: "If you control Jabba the Hutt (as a leader or unit), this unit costs 1
// resource less to play." Matched by TITLE so every Jabba printing counts, and the leader zone
// counts whether or not he is deployed (a leader in the zone is still a leader you control).
function jabbasRancorDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "SHD_091") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  if (CardTitle(p.leader.cardId) === "Jabba the Hutt") return 1;
  const hasJabbaUnit = [...p.groundArena, ...p.spaceArena]
    .some(u => CardTitle(u.cardId) === "Jabba the Hutt");
  return hasJabbaUnit ? 1 : 0;
}

// SOR_248 Volunteer Soldier and its TWI_254 reprint: "If you control a Trooper unit, this unit
// costs 1 resource less to play." The card being played is not in play yet, so it can't count itself.
function volunteerSoldierDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "SOR_248" && cardId !== "TWI_254") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const hasTrooper = [...p.groundArena, ...p.spaceArena]
    .some(u => TraitContains(u.cardId, "Trooper", player, u.playId));
  return hasTrooper ? 1 : 0;
}

// TS26_60 Take Charge: costs 1 resource less to play for each friendly LEADER unit. IsLeader()
// also counts a Vehicle carrying a pilot leader, matching Admiral Motti's aura.
function takeChargeDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "TS26_60") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena]
    .filter(u => Unit.FromInterface(u).IsLeader())
    .length;
}

// HMW_173 Rebel Operation: costs 1 resource less to play for each friendly Rebel unit and leader.
// A deployed leader IS a unit, so it is counted once (as the unit); an undeployed one counts as the
// leader. Traits are read live (TraitContains) so a granted or suppressed Rebel trait is honoured.
function rebelOperationDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "HMW_173") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const units = [...p.groundArena, ...p.spaceArena]
    .filter(u => TraitContains(u.cardId, "Rebel", player, u.playId)).length;
  const leaderCounts = !p.leader.deployed
    && LeaderSideTraits(p.leader.cardId, p.leader.flipped === true).includes("Rebel");
  return units + (leaderCounts ? 1 : 0);
}

// JTL_101 Red Leader: costs 1 resource less to play for each friendly Pilot unit and upgrade.
function redLeaderPilotDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "JTL_101") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const friendly = [...p.groundArena, ...p.spaceArena];
  let count = 0;
  for (const u of friendly) {
    if (TraitContains(u.cardId, "Pilot", player, u.playId)) count++;
    count += u.upgrades.filter(upg => IsPilotUpgrade(upg.cardId)).length;
  }
  return count;
}

/**
 * HMW_145 Origin Tree Shyyyo — "While you control a Kashyyyk base, the first, second, and third
 * units you play each round cost 1 less, 2 less, and 3 less, respectively."
 *
 * The rung is read from `cardsPlayedThisRound`, which already separates `playedAs: "Unit"` from
 * Event / Upgrade / Pilot. That distinction is the ability's wording ("the first … UNITS you
 * play") and it comes for free: an event between two units does not advance the ladder, and a
 * Piloting card played as an upgrade neither takes a rung nor advances one.
 *
 * Two consequences of reading "while you control" as a live board check, both confirmed rulings:
 *   - Shyyyo never discounts HIMSELF. His cost is computed while he is still in hand, so there is
 *     no Shyyyo in play to satisfy the condition.
 *   - He still COUNTS as a unit played, so after he lands the next unit is the second rung, not
 *     the first.
 *
 * Multiple Shyyyos stack: each is an independent static ability, so two out means -2/-4/-6.
 */
function originTreeShyyyoDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;

  const p = player === 1 ? game.player1 : game.player2;
  if (!TraitContains(p.base.cardId, "Kashyyyk", player)) return 0;

  const shyyyoCount = [...p.groundArena, ...p.spaceArena]
    .filter(u => u.cardId === "HMW_145" && !Unit.FromInterface(u).LostAbilities())
    .length;
  if (shyyyoCount === 0) return 0;

  // Units played BEFORE this one — this card is not in the ledger until the play completes.
  const unitsPlayed = game.roundState.cardsPlayedThisRound
    .filter(e => e.fromPlayer === player && e.playedAs === "Unit")
    .length;
  const rung = unitsPlayed + 1;          // 1st, 2nd, 3rd …
  if (rung > 3) return 0;                // the ladder ends at three
  return rung * shyyyoCount;
}

/**
 * The full cost to play `cardId` from hand: printed cost + aspect penalty + taxes − discounts.
 * The single definition used by BOTH the playability check (what the UI offers) and the payment
 * path in dispatch-listener (what actually gets charged) — they must never disagree.
 */
/** Prefix of JTL_232 Jump to Lightspeed's free-copy marker; the returned unit's cardId follows it. */
export const JUMP_TO_LIGHTSPEED_FREE = "JTL_232_free:";

/** "A copy of" a card: same title AND subtitle, so reprints count and a different Falcon doesn't. */
export function IsCopyOf(cardId: string, otherCardId: string): boolean {
  return CardTitle(cardId) === CardTitle(otherCardId) && CardSubtitle(cardId) === CardSubtitle(otherCardId);
}

/**
 * JTL_232 Jump to Lightspeed — "The next time you play a copy of that unit this phase, you may play
 * it for free." Index of this player's marker that `cardId` would use, or -1. Units only: playing a
 * copy as a Pilot upgrade doesn't use it.
 */
export function JumpToLightspeedMarkerIndex(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return -1;
  return game.currentEffects.findIndex(e =>
    e.affectedPlayer === player
    && e.cardId.startsWith(JUMP_TO_LIGHTSPEED_FREE)
    && IsCopyOf(e.cardId.slice(JUMP_TO_LIGHTSPEED_FREE.length), cardId));
}

export function playCost(game: GameState, player: PlayerId, cardId: string): number {
  // Free means free: nothing is owed, aspect penalty included. Never worse than paying, so it is
  // applied without asking.
  if (JumpToLightspeedMarkerIndex(game, player, cardId) !== -1) return 0;
  return starhawkHalves(game, player, rawPlayCost(game, player, cardId));
}

/**
 * JTL_105 The Starhawk — "While paying costs, you pay half as many resources, rounded up." Applied
 * last, to the cost after every other modifier; only while a Starhawk you control is in play.
 */
function starhawkHalves(game: GameState, player: PlayerId, cost: number): number {
  const p = player === 1 ? game.player1 : game.player2;
  const starhawk = [...p.groundArena, ...p.spaceArena].some(u => u.cardId === "JTL_105" && !Unit.FromInterface(u).LostAbilities());
  return starhawk ? Math.ceil(cost / 2) : cost;
}

/** Discounts a unit gives itself: TS26_14 Yoda, TWI_151 Resolute, TWI_197 Republic Attack Pod, TS26_36 Tribunal. */
function selfConditionDiscount(game: GameState, player: PlayerId, cardId: string): number {
  const p = player === 1 ? game.player1 : game.player2;
  if (cardId === "TS26_14") return p.resources.length >= 7 ? 2 : 0;
  // TS26_36 Tribunal — 2 less for each other card you played this phase. The round ledger, because it
  // alone records Pilot plays. It is read before Tribunal itself is written there.
  if (cardId === "TS26_36") return 2 * game.roundState.cardsPlayedThisRound.filter(c => c.fromPlayer === player).length;
  // TWI_151 Resolute — 1 less for every 5 damage on your base.
  if (cardId === "TWI_151") return Math.floor(p.base.damage / 5);
  if (cardId === "TWI_197") return p.groundArena.length + p.spaceArena.length >= 3 ? 1 : 0;
  return 0;
}

// SEC_261 Inspiring Senator: the next Official unit you play this phase costs 1 resource less.
function officialNextUnitDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit" || !TraitContains(cardId, "Official", player)) return 0;
  return game.currentEffects.filter(e => e.cardId === "SEC_261" && e.affectedPlayer === player).length;
}
/** SEC_064 Congress of Malastare — "The first upgrade you play each phase costs 1 resource less." */
function firstUpgradeDiscount(game: GameState, player: PlayerId, cardId: string, asPilot = false): number {
  if (!asPilot && CardType(cardId) !== "Upgrade") return 0;
  // The round ledger says HOW each card was played, which tells a Pilot upgrade from the same card as a unit.
  if (game.roundState.cardsPlayedThisRound.some(c => c.fromPlayer === player && (c.playedAs === "Upgrade" || c.playedAs === "Pilot"))) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena].some(u => u.cardId === "SEC_064" && !Unit.FromInterface(u).LostAbilities()) ? 1 : 0;
}
/** LOF_108 Malakili — "The first Creature unit you play each phase costs 1 resource less." */
function malakiliDiscount(game: GameState, player: PlayerId, cardId: string): number {
  const creature = (id: string) => CardType(id) === "Unit" && TraitContains(id, "Creature", player);
  if (!creature(cardId) || game.roundState.cardsPlayedThisPhase.some(c => c.fromPlayer === player && creature(c.cardId))) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena].some(u => u.cardId === "LOF_108" && !Unit.FromInterface(u).LostAbilities()) ? 1 : 0;
}
function rawPlayCost(game: GameState, player: PlayerId, cardId: string): number {
  // A cost can't go below 0 — The Invisible Hand's 9 off outstrips most cards on its own.
  return Math.max(0, CardCost(cardId)
    + aspectPenalty(game, player, cardId)
    + delMeekoEventTax(game, player, cardId)
    + raddusTax(game, player, cardId)
    - guardianOfTheWhillsDiscount(game, player, cardId)
    - traitAttachUpgradeDiscount(game, player, cardId)
    - forceChokeDiscount(game, player, cardId)
    - bravadoDiscount(game, player, cardId)
    - sizeMattersNotDiscount(game, player, cardId)
    - jabbaTheTrickDiscount(game, player, cardId)
    - benduDiscount(game, player, cardId)
    - gnkPowerDroidDiscount(game, player, cardId)
    - malakiliDiscount(game, player, cardId)
    - (NameBlanked(game, cardId, player) ? 0 : selfConditionDiscount(game, player, cardId))
    - firstUpgradeDiscount(game, player, cardId)
    - officialNextUnitDiscount(game, player, cardId)
    - wedgeNextPilotDiscount(game, player, cardId)
    - piettCapitalShipDiscount(game, player, cardId)
    - morganNextUnitDiscount(game, player, cardId)
    - imperialNextUnitDiscount(game, player, cardId)
    - tranquilityRepublicDiscount(game, player, cardId)
    - honorBoundPartisanDiscount(game, player, cardId)
    - valuedNextUnitDiscount(game, player, cardId)
    - redLeaderPilotDiscount(game, player, cardId)
    - reputableHunterDiscount(game, player, cardId)
    - jabbasRancorDiscount(game, player, cardId)
    - (NameBlanked(game, cardId, player) ? 0 : volunteerSoldierDiscount(game, player, cardId))
    - takeChargeDiscount(game, player, cardId)
    - rebelOperationDiscount(game, player, cardId)
    - originTreeShyyyoDiscount(game, player, cardId)
    - moffGideonDiscount(game, player, cardId)
    - queenAmidalaTheedDiscount(game, player, cardId)
    - nextEventDiscount(game, player, cardId)
    - nextCardDiscount(game, player, cardId)
    - republicDefenseCarrierDiscount(game, player, cardId)
    - forTheRepublicDiscount(game, player, cardId)
    - krennicFirstWhenDefeatedDiscount(game, player, cardId)
    - deathStarPlansDiscount(game, player, cardId)
    - phoenixSquadronDiscount(game, player, cardId)
    - nextUnderworldUnitDiscount(game, player, cardId)
    - (NameBlanked(game, cardId, player) ? 0 : jtlConditionalSelfDiscount(game, player, cardId))
    - nextResistanceCardDiscount(game, player, cardId)
    - aggrocrabDiscount(game, player, cardId)
    - masterCodebreakerDiscount(game, player, cardId)
    + moffGideonTax(game, player, cardId)
    + NamedCostTax(game, player, cardId)
  );
}

/** JTL_188 Moff Gideon — "Each unit that opponent plays this phase costs 1 resource more." Stacks. */
function moffGideonTax(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;
  return game.currentEffects.filter(e => e.cardId === "JTL_188_tax" && e.affectedPlayer === player).length;
}

/** LAW_229 The Master Codebreaker — "The first Gambit card you play each round costs 1 resource less." */
function masterCodebreakerDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (!TraitContains(cardId, "Gambit", player)) return 0;
  if (game.roundState.cardsPlayedThisRound.some(c => c.fromPlayer === player && TraitContains(c.cardId, "Gambit", player))) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena].some(u => u.cardId === "LAW_229" && !Unit.FromInterface(u).LostAbilities()) ? 1 : 0;
}

/** HMW_184 Aggrocrab — "While you have the initiative, this unit costs 1 resource less to play." */
function aggrocrabDiscount(game: GameState, player: PlayerId, cardId: string): number {
  return cardId === "HMW_184" && game.initiativePlayer === player ? 1 : 0;
}

/**
 * Units that discount themselves:
 *   JTL_138 Decimator of Dissidents — 1 less if you dealt indirect damage this phase;
 *   JTL_163 AT-DP Occupier — 1 less per damaged ground unit;
 *   JTL_204 Home One — 3 less if an opponent controls 3 or more space units.
 */
function jtlConditionalSelfDiscount(game: GameState, player: PlayerId, cardId: string): number {
  const opp = player === 1 ? game.player2 : game.player1;
  switch (cardId) {
    case "JTL_138":
      return game.currentEffects.some(e => e.cardId === INDIRECT_DEALT_THIS_PHASE && e.affectedPlayer === player) ? 1 : 0;
    case "JTL_163":
      return [...game.player1.groundArena, ...game.player2.groundArena].filter(u => u.damage > 0).length;
    case "JTL_204":
      return opp.spaceArena.length >= 3 ? 3 : 0;
    case "JTL_191": { // Invincible — "If you control a unique Separatist card": a unit in play, your leader
                      // card (deployed or not), or an upgrade you control.
      const own = player === 1 ? game.player1 : game.player2;
      const isUniqueSeparatist = (id: string) => CardIsUnique(id) && TraitContains(id, "Separatist", player);
      const onBoard = [...own.groundArena, ...own.spaceArena];
      return isUniqueSeparatist(own.leader.cardId)
        || onBoard.some(u => isUniqueSeparatist(u.cardId))
        || onBoard.some(u => u.upgrades.some(up => up.controller === player && isUniqueSeparatist(up.cardId))) ? 1 : 0;
    }
    case "LAW_179": // Fear and Dead Men — 1 less per card discarded from your hand this phase.
      return (game.roundState.cardsDiscardedThisPhase ?? []).filter(d => d.player === player && d.from === "Hand").length;
    case "ASH_104": { // Dathomiri Magicks — 1 less if you control a Force unit.
      const own = player === 1 ? game.player1 : game.player2;
      return [...own.groundArena, ...own.spaceArena].some(u => TraitContains(u.cardId, "Force", player, u.playId)) ? 1 : 0;
    }
    case "SEC_131": // Let's Talk — 3 less if a friendly unit left play this phase.
      return game.roundState.cardsLeftPlayThisPhase.some(e => e.fromPlayer === player) ? 3 : 0;
    case "TS26_61": { // Encircle — 1 less for each friendly unit.
      const own = player === 1 ? game.player1 : game.player2;
      return own.groundArena.length + own.spaceArena.length;
    }
    case "TS26_83": // Take Aim
    case "TS26_47": // Take Cover
    case "TS26_71": { // Take Action — 1 less for each friendly leader unit.
      const own = player === 1 ? game.player1 : game.player2;
      return [...own.groundArena, ...own.spaceArena].filter(u => IsLeaderUnit(u)).length;
    }
    case "HMW_240": { // Sandstorm — "While you control a Tatooine base, this event costs 1 resource less to play."
      const own = player === 1 ? game.player1 : game.player2;
      return TraitContains(own.base.cardId, "Tatooine", player) ? 1 : 0;
    }
    default:
      return 0;
  }
}


/** JTL_098 Snap Wexley — "The next Resistance card you play this phase costs 1 resource less." */
export const NEXT_RESISTANCE_DISCOUNT = "JTL_098_next_resistance";
function nextResistanceCardDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) === "Leader" || !TraitContains(cardId, "Resistance", player)) return 0;
  return game.currentEffects.filter(e => e.cardId === NEXT_RESISTANCE_DISCOUNT && e.affectedPlayer === player).length;
}

/** TWI_098 Republic Defense Carrier — 1 less per unit the opponent with the most units controls. */
function republicDefenseCarrierDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "TWI_098") return 0;
  const opp = player === 1 ? game.player2 : game.player1;
  return opp.groundArena.length + opp.spaceArena.length;
}

/** TWI_051 For The Republic — 2 less while you control 3 or more Republic units. */
function forTheRepublicDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "TWI_051") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const republic = [...p.groundArena, ...p.spaceArena].filter(u => TraitContains(u.cardId, "Republic", player, u.playId)).length;
  return republic >= 3 ? 2 : 0;
}

/**
 * JTL_032 Director Krennic (On the Verge of Greatness) — "The first unit you play each round that has
 * a 'When Defeated' ability costs 1 resource less." Once per Krennic; spent by the round ledger.
 */
/**
 * JTL_260 Death Star Plans — "Attached unit gains: 'The first unit you play each round costs 2
 * resources less.'" One 2-resource discount per copy attached to a unit you control (the unit must
 * still have its abilities), spent for the round once you have played any unit.
 */
function deathStarPlansDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  let copies = 0;
  for (const u of [...p.groundArena, ...p.spaceArena]) {
    if (!u.upgrades.some(up => up.cardId === "JTL_260") || Unit.FromInterface(u).LostAbilities()) continue;
    copies += u.upgrades.filter(up => up.cardId === "JTL_260").length;
  }
  if (copies === 0) return 0;
  const alreadyPlayedUnit = game.roundState.cardsPlayedThisRound
    .some(c => c.fromPlayer === player && c.playedAs === "Unit");
  return alreadyPlayedUnit ? 0 : 2 * copies;
}

/** LAW_110 Phoenix Squadron Fighters — "This unit costs 1 resource less to play for each friendly damaged unit." */
function phoenixSquadronDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (cardId !== "LAW_110") return 0;
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena].filter(u => u.damage > 0).length;
}

/** LAW_158 Khetanna — "The next Underworld unit you play this phase costs 1 resource less." */
export const NEXT_UNDERWORLD_DISCOUNT = "LAW_158_next_underworld";
function nextUnderworldUnitDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit" || !TraitContains(cardId, "Underworld", player)) return 0;
  return game.currentEffects.filter(e => e.cardId === NEXT_UNDERWORLD_DISCOUNT && e.affectedPlayer === player).length;
}

function krennicFirstWhenDefeatedDiscount(game: GameState, player: PlayerId, cardId: string): number {
  if (CardType(cardId) !== "Unit" || !CardHasWhenDefeated(cardId)) return 0;
  const p = player === 1 ? game.player1 : game.player2;
  const krennics = [...p.groundArena, ...p.spaceArena].filter(u => u.cardId === "JTL_032" && !Unit.FromInterface(u).LostAbilities()).length;
  if (krennics === 0) return 0;
  const alreadyPlayed = game.roundState.cardsPlayedThisRound
    .some(c => c.fromPlayer === player && c.playedAs === "Unit" && CardHasWhenDefeated(c.cardId));
  return alreadyPlayed ? 0 : krennics;
}

/**
 * SHD_094 Palpatine's Return: what it costs to play `cardId` out of the discard — 6 resources less,
 * or 8 less when it's a Force unit. Shared by the eligibility filter (which units are offered) and
 * the payment path, so the two can't disagree.
 */
export function palpatinesReturnCost(game: GameState, player: PlayerId, cardId: string): number {
  const discount = TraitContains(cardId, "Force", player) ? 8 : 6;
  return Math.max(0, playCost(game, player, cardId) - discount);
}

/**
 * The cost to play a Pilot card as an upgrade on a Vehicle: its piloting cost plus the same
 * aspect penalty. Card-cost discounts (Bendu, GNK, …) key off the printed cost and do not apply.
 */
export function pilotPlayCost(game: GameState, player: PlayerId, cardId: string): number {
  return Math.max(0, PilotingCost(cardId) + aspectPenalty(game, player, cardId, { asPilot: true })
    + raddusTax(game, player, cardId) // a cost increase on the CARD, however it is played
    - wedgeNextPilotDiscount(game, player, cardId) // "This includes Piloting costs."
    - firstUpgradeDiscount(game, player, cardId, true)
    - nextCardDiscount(game, player, cardId)); // "the next CARD you play"
}

/** SOR_062 Regional Governor: while in play, opponents can't play the card named on entry. */
export function regionalGovernorBlocks(game: GameState, player: PlayerId, cardId: string): boolean {
  if (PlayBlockedByName(game, player, cardId)) return true;
  // SEC_126 Trade Route Taxation — "they can't play events for this phase".
  if (CardType(cardId) === "Event" && game.currentEffects.some(e => e.cardId === "SEC_126_no_events" && e.affectedPlayer === player)) return true;
  // SEC_145 Confidence in Victory — "Play only as your first action in the action phase."
  if (cardId === "SEC_145" && game.currentEffects.some(e => e.cardId === ACTED_THIS_PHASE && e.affectedPlayer === player)) return true;
  // SEC_053 One in a Million — "This card can't be played from your hand."
  if (cardId === "SEC_053") return true;
  return false;
}

/**
 * The aspect icons the player's base + leader do NOT cover, as a multiset — a card with two
 * Aggression icons against a single Aggression source leaves one uncovered.
 * The one place aspect matching is defined; everything else counts or filters this list.
 */
export function uncoveredAspects(game: GameState, player: PlayerId, aspects: string[]): string[] {
  const p = player === 1 ? game.player1 : game.player2;
  const provided = [
    ...CardAspects(p.base.cardId),
    // The face a double-sided leader is SHOWING, not the union of both faces (TWI_017).
    ...LeaderSideAspects(p.leader.cardId, p.leader.flipped === true),
  ];
  const counts = new Map<string, number>();
  for (const a of provided) counts.set(a, (counts.get(a) ?? 0) + 1);

  const uncovered: string[] = [];
  for (const a of aspects) {
    const rem = counts.get(a) ?? 0;
    if (rem > 0) counts.set(a, rem - 1);
    else uncovered.push(a);
  }
  return uncovered;
}

function aspectPenaltyForAspects(game: GameState, player: PlayerId, aspects: string[]): number {
  return uncoveredAspects(game, player, aspects).length * 2;
}

function hasTechInPlay(game: GameState, player: PlayerId): boolean {
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena].some(
    u => u.cardId === "SHD_248" && !Unit.FromInterface(u).LostAbilities(),
  );
}

export function effectiveSmuggleCost(
  game: GameState,
  player: PlayerId,
  resource: Resource,
): number | null {
  const { cardId } = resource;
  if (NameBlanked(game, cardId, player)) return null; // SEC_046: no Smuggle
  let best: number | null = null;

  const ownBase = SmuggleCost(cardId);
  if (ownBase >= 0) {
    const ownCost = ownBase + aspectPenaltyForAspects(game, player, SmuggleAspects(cardId));
    best = best === null ? ownCost : Math.min(best, ownCost);
  }

  if (hasTechInPlay(game, player)) {
    const techCost = CardCost(cardId) + 2 + aspectPenaltyForAspects(game, player, CardAspects(cardId));
    best = best === null ? techCost : Math.min(best, techCost);
  }

  return best === null ? null : best + raddusTax(game, player, cardId);
}

export function ResourceIsSmuggleable(game: GameState, player: PlayerId, resource: Resource): boolean {
  return smuggleBlocker(game, player, resource.playId) === null;
}

/** Why `player` can't Smuggle that resource now, or null when they can. `discount` as in SHD_017 Lando. */
export function smuggleBlocker(game: GameState, player: PlayerId, playId: string, discount = 0): string | null {
  return WithAmbientGame(game, () => {
    const p = player === 1 ? game.player1 : game.player2;
    const resource = p.resources.find(r => r.playId === playId);
    if (!resource) return `Resource ${playId} not found for player ${player}.`;
    const { cardId } = resource;
    const base = effectiveSmuggleCost(game, player, resource);
    if (base === null) return `Resource ${playId} (${cardId}) cannot be Smuggled.`;
    const cost = Math.max(0, base - discount);
    if (spendableFor(game, player) < cost) return `Player ${player} cannot afford Smuggle cost of ${cost}.`;
    // SHD_036 First Light — "deal 4 damage to a friendly unit" is part of its Smuggle cost.
    if (cardId === "SHD_036" && p.groundArena.length + p.spaceArena.length === 0)
      return `${CardTitle("SHD_036")} needs a friendly unit to damage.`;
    if (regionalGovernorBlocks(game, player, cardId)) return `${CardTitle(cardId)} can't be played.`;
    if (CardType(cardId) === "Upgrade" && UpgradeEligibleTargets(cardId, game, player).length === 0)
      return `${CardTitle(cardId)} has nothing to attach to.`;
    return null;
  });
}

// SOR_199 Bamboozle: playable via alternate cost if hand has another Cunning card.
function bamboozleAltCostAvailable(game: GameState, player: PlayerId): boolean {
  const p = player === 1 ? game.player1 : game.player2;
  const allCunningCount = p.hand.filter(c => CardAspects(c.cardId).includes("Cunning")).length;
  // Subtract the Bamboozle card itself being played — need at least one other Cunning card.
  return allCunningCount - 1 > 0;
}

/**
 * `costDelta` is a discount taken off the full cost (aspect penalty included), for "play a card
 * from your hand. It costs N less" abilities checking a card before offering it.
 */
/**
 * Hand indices of the units this player can play right now paying their normal cost — the offer for
 * "play a unit from your hand (paying its cost)" (HMW_008 General Grievous). `filter` narrows the
 * kind of unit the ability names ("a Fringe or Underworld unit" — HMW_002 Maz Kanata).
 */
export function PlayableUnitHandIndices(
  game: GameState,
  player: PlayerId,
  costDelta = 0,
  filter?: (cardId: string) => boolean,
): number[] {
  return (player === 1 ? game.player1 : game.player2).hand
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => CardType(c.cardId) === "Unit"
      && (!filter || filter(c.cardId))
      && CardIsPlayable(game, player, c.cardId, costDelta))
    .map(({ i }) => i);
}

/** What a card costs when an ability plays it for `discount` less — never below 0. */
export function discountedPlayCost(game: GameState, player: PlayerId, cardId: string, discount: number): number {
  return Math.max(0, playCost(game, player, cardId) - discount);
}

/**
 * Units in this player's discard pile they can afford to play right now at `discount` less — the
 * offer side of "play a unit from your discard pile. It costs N resources less" (TWI_189, HMW_204).
 * Priced through the same playCost/spendableFor pipeline that charges the play, so the offer can't
 * list a card the payment then refuses. `extraFilter` carries card-specific limits (TWI_189 only
 * allows units defeated this phase).
 */
export function DiscardUnitsPlayableAtDiscount(
  game: GameState,
  player: PlayerId,
  discount: number,
  extraFilter?: (entry: { cardId: string; playId: string }) => boolean,
): string[] {
  const spendable = spendableFor(game, player);
  return (player === 1 ? game.player1 : game.player2).discard
    .filter(d => CardType(d.cardId) === "Unit")
    .filter(d => !extraFilter || extraFilter(d))
    .filter(d => discountedPlayCost(game, player, d.cardId, discount) <= spendable)
    .map(d => d.playId);
}

/**
 * "Play a unit that was defeated this phase from your discard pile. It costs N resources less" —
 * TWI_189 Unnatural Life, HMW_016 Maul, IC27_042 Obi-Wan Kenobi. "Defeated this phase" is read off
 * the left-play ledger, so a unit discarded from hand or deck never qualifies: it was never in play.
 */
export function DefeatedThisPhaseDiscardUnitsAtDiscount(game: GameState, player: PlayerId, discount: number): string[] {
  const defeated = new Set(
    game.roundState.cardsLeftPlayThisPhase
      .filter(c => c.fromPlayer === player && (c.reason === "defeated" || c.reason === "token-defeated"))
      .map(c => c.playId),
  );
  return DiscardUnitsPlayableAtDiscount(game, player, discount, d => defeated.has(d.playId));
}

/**
 * "While playing this unit, you may defeat any number of ready resources you control. For each
 * resource defeated this way, this unit costs N resources less to play." → N, or 0 for a card
 * without it.
 *   HMW_049 Greater Sarlacc — 3 per resource.
 */
export function ResourceDefeatDiscount(cardId: string): number {
  return cardId === "HMW_049" ? 3 : 0;
}

/**
 * How many ready resources may be defeated while playing `cardId` at `fullCost` (its cost before
 * the defeats): `min` is the fewest that make the play affordable, `max` the most that still lower
 * what is paid. Null when the card has no such ability or no count makes it affordable.
 *
 * Each defeat removes one ready resource from the pool AND takes the discount off the cost, so
 * `k` defeats are affordable when spendable - k >= fullCost - discount × k. Credits are spendable
 * but are not resources, so they can never be defeated this way.
 */
export function ResourceDefeatRange(
  game: GameState,
  player: PlayerId,
  cardId: string,
  fullCost: number,
): { min: number; max: number } | null {
  const discount = ResourceDefeatDiscount(cardId);
  if (discount === 0) return null;
  const p = player === 1 ? game.player1 : game.player2;
  const ready = p.resources.filter(r => r.ready).length;
  const shortfall = fullCost - spendableFor(game, player);
  // A discount of 1 per defeat nets nothing, so it can never close a shortfall.
  const min = shortfall <= 0 ? 0 : discount > 1 ? Math.ceil(shortfall / (discount - 1)) : Infinity;
  const max = Math.min(ready, Math.ceil(fullCost / discount));
  return min <= max ? { min, max } : null;
}

/**
 * HMW_125 The Marauder — "While playing this unit, you may choose any number of friendly units. Deal
 * 1 damage to each of them. For each unit chosen this way, this unit costs 1 resource less." How
 * many friendly units may be chosen while playing `cardId` at `fullCost`: `min` is the fewest that
 * make it affordable, `max` every friendly unit. Null for any other card, or when even choosing
 * them all leaves it unaffordable.
 */
export function FriendlyDamageDiscountRange(
  game: GameState,
  player: PlayerId,
  cardId: string,
  fullCost: number,
): { min: number; max: number } | null {
  if (cardId !== "HMW_125") return null;
  const p = player === 1 ? game.player1 : game.player2;
  const max = p.groundArena.length + p.spaceArena.length;
  const min = Math.max(0, fullCost - spendableFor(game, player));
  return min <= max ? { min, max } : null;
}

/** Safe to call from the browser, where no ambient game is set (see WithAmbientGame). */
/** Why `player` can't play that card from hand now, or null when they can. */
export function playHandBlocker(game: GameState, player: PlayerId, cardId: string, costDelta = 0): string | null {
  return WithAmbientGame(game, () => {
    const p = player === 1 ? game.player1 : game.player2;
    if (!p.hand.some(c => c.cardId === cardId)) return `Card ${cardId} not found in Player ${player}'s hand.`;
    if (regionalGovernorBlocks(game, player, cardId)) return `Regional Governor prevents playing ${CardTitle(cardId) ?? cardId}.`;
    if (cardIsPlayable(game, player, cardId, costDelta)) return null;
    if (CardType(cardId) === "Upgrade" && UpgradeEligibleTargets(cardId, game, player).length === 0)
      return `${CardTitle(cardId)} has nothing to attach to.`;
    return `Player ${player} cannot afford ${cardId}.`;
  });
}

export function CardIsPlayable(game: GameState, player: PlayerId, cardId: string, costDelta = 0): boolean {
  return WithAmbientGame(game, () => cardIsPlayable(game, player, cardId, costDelta));
}

function cardIsPlayable(game: GameState, player: PlayerId, cardId: string, costDelta: number): boolean {
  if (regionalGovernorBlocks(game, player, cardId)) return false;

  const p = player === 1 ? game.player1 : game.player2;
  const readyResources = spendableFor(game, player);
  const fullCost = Math.max(0, playCost(game, player, cardId) - costDelta);

  // SOR_199 Bamboozle: can be played via alternate cost (discard a Cunning card from hand).
  if (cardId === "SOR_199" && bamboozleAltCostAvailable(game, player)) return true;
  const exploitAmt = ExploitAmount(cardId, "hand", player, true);
  const numUnits = p.groundArena.length + p.spaceArena.length;
  const minUnitCost = Math.max(0, fullCost - Math.min(exploitAmt, numUnits) * 2);

  // Check if piloting is an option
  const pilotBase = NameBlanked(game, cardId, player) ? -1 : PilotingCost(cardId);
  if (pilotBase >= 0) {
    // Must match the payment path exactly: piloting cost + aspect penalty. (This used to be
    // `fullCost - CardCost`, which wrongly folded card-cost discounts and taxes into it.)
    const pilotFullCost = Math.max(0, pilotPlayCost(game, player, cardId) - costDelta);
    const canAffordPilot = readyResources >= pilotFullCost;
    // By card: R2-D2 may join a Vehicle that already has a Pilot.
    const hasVehicle = PilotingEligibleVehicles(game, player, cardId).length > 0;
    if (canAffordPilot && hasVehicle) return true;
  }

  // An upgrade that's cheaper on some hosts is playable if it's affordable on one of them.
  const hostDependent = HostDependentUpgradeCost(game, player, cardId);
  if (hostDependent && readyResources >= hostDependent.waived) return true;

  // HMW_049 Greater Sarlacc — affordable if some number of ready resources defeated covers it.
  if (ResourceDefeatRange(game, player, cardId, fullCost)) return true;
  // HMW_125 The Marauder — affordable if damaging enough friendly units covers it.
  if (FriendlyDamageDiscountRange(game, player, cardId, fullCost)) return true;

  if (readyResources < minUnitCost) return false;

  if (CardType(cardId) === "Upgrade") {
    return UpgradeEligibleTargets(cardId, game, player).length > 0;
  }

  return true;
}

/**
 * LOF_001 Kylo Ren (deployed) — "When Deployed: Play any number of upgrades from your discard pile on
 * this unit (one at a time, paying their costs)." The next offer: upgrades in the discard that can go
 * on him and that you can pay for. Null once there are none.
 */
export function KyloUpgradeFromDiscardOffer(game: GameState, player: PlayerId): AbilityOptionPending | null {
  const p = player === 1 ? game.player1 : game.player2;
  const kylo = p.leader.deployedPlayId;
  if (p.leader.cardId !== "LOF_001" || !kylo) return null;
  const options = p.discard.filter(c => CardType(c.cardId) === "Upgrade"
    && UpgradeEligibleTargets(c.cardId, game, player).includes(kylo)
    && spendableFor(game, player) >= playCost(game, player, c.cardId));
  if (options.length === 0) return null;
  return {
    type: "ability-option", cardId: "LOF_001_wd", player,
    helperText: "Play an upgrade from your discard pile on Kylo Ren?", yesLabel: "Play one", noLabel: "Done",
    onYes: { type: "ability-target", cardId: "LOF_001_wd", player, fromPlayIds: options.map(c => c.playId), continuation: null },
    continuation: null,
  };
}
