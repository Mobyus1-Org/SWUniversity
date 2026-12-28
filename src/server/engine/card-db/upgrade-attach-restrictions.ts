import type { GameState } from "@/lib/engine/game";
import { Unit } from "@/server/engine/unit";
import type { PlayerId } from "@/lib/engine/core-models";
import { CardIsLeader, IsLeaderUnit, TraitContains } from "../core-functions";
import { CardCost, CardIsUnique, CardType } from "@/server/engine/card-db/generated";
import { PilotingCost } from "@/server/engine/card-db/keyword-dictionaries.ts/piloting";
import { LeaderDeployPilotThreshold } from "./keyword-dictionaries.ts/leader-pilot-deploy";
import { BaseTargetId, HasFortify } from "@/server/engine/card-db/keyword-dictionaries.ts/fortify";

function ownUnits(game: GameState, player: PlayerId) {
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena];
}

function allUnits(game: GameState) {
  return [
    ...game.player1.groundArena, ...game.player1.spaceArena,
    ...game.player2.groundArena, ...game.player2.spaceArena,
  ];
}

/**
 * Returns the playIds of units eligible to receive the given upgrade.
 * Default: any unit on the board (no restriction).
 * Cards with attach restrictions get their own case.
 */
export function UpgradeEligibleTargets(
  upgradeCardId: string,
  game: GameState,
  player: PlayerId,
): string[] {
  // Fortify — "Attach this to your base, not a unit." The only upgrade class whose host is not a
  // unit, so it short-circuits before any of the unit filters below and stays playable even with
  // an empty board.
  if (HasFortify(upgradeCardId)) return [BaseTargetId(player)];

  const friendly = ownUnits(game, player);
  const everyone = allUnits(game);

  switch (upgradeCardId) {
    // "Attach to a non-Vehicle unit."
    case "IC27_085": // reprint of SHD_104
    case "SOR_053": //Luke's Lightsaber
    case "SOR_054": //Jedi Lightsaber
    case "LAW_200": // Salvaged Blaster
    case "SOR_071": //Electrostaff
    case "SOR_136": //Vader's Lightsaber
    case "SOR_137": //Fallen Lightsaber
    case "SHD_073": //Mandalorian Armor
    case "SHD_074": //Vambrace Grappleshot
    case "SHD_104": //Inspiring Mentor
    case "SHD_126": //The Darksaber
    case "SHD_174": //Hotshot DL-44 Blaster
    case "SHD_177": //Vambrace Flamethrower
    case "SHD_224": //Boba Fett's Armor
    case "SHD_225": //Jetpack
    case "TWI_121": //General's Blade
    case "TWI_152": //Mace Windu's Lightsaber
    case "TWI_236": //Grievous's Wheel Bike
    case "TWI_248": //Ahsoka's Padawan Lightsaber
    case "TWI_256": //Hold-Out Blaster
    case "LOF_040": //Kylo Ren's Lightsaber
    case "LOF_053": //Heirloom Lightsaber
    case "LOF_090": //Inquisitor's Lightsaber
    case "LOF_102": //Yoda's Lightsaber
    case "LOF_122": //Pillio Star Compass
    case "LOF_171": //Heavy Blaster Cannon
    case "LOF_187": //Corrupted Saber
    case "LOF_215": //Ascension Cable
    case "LOF_238": //Darth Revan's Lightsabers
    case "SEC_156": //Nemik's Manifesto
    case "LAW_111": //Leia's Disguise
    case "LAW_126": //Adventurer Sniper Rifle
    case "LAW_150": //Fulcrum
    case "LAW_186": //Enfys Nest's Helmet
    case "LAW_201": //Thermal Detonator
    case "TS26_22": //The Darksaber
    case "TS26_35": //Ahsoka's Lightsabers
    case "TS26_52": //Sith Traditions
    case "TS26_63": //Rex's DC-17s
    case "TS26_55": //Blade of Talzin
    case "ASH_114": //Sabine's Lightsaber - Not Alone
    case "ASH_066": //Luke's Jedi Lightsaber
    case "ASH_183": //Whistling Birds
    case "ASH_055": //Blade of Talzin
    case "ASH_180": //Bokken Saber
    case "HMW_127": //Chewbacca's Bowcaster — Handcrafted Tradition
      return everyone.filter(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId)).map(u => u.playId);

    // "Attach to a Capital Ship or Transport unit."
    case "JTL_227": //Superheavy Ion Cannon
      return everyone.filter(u => TraitContains(u.cardId, "Capital Ship", u.controller, u.playId)
        || TraitContains(u.cardId, "Transport", u.controller, u.playId)).map(u => u.playId);

    // "Attach to a non-Vehicle unit with 3 or less power." Current power, so a shrunk unit qualifies.
    case "HMW_235": //Gaderffii Stick
      return everyone.filter(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId)
        && Unit.FromInterface(u).CurrentPower() <= 3).map(u => u.playId);

    // "Attach to a damaged unit."
    case "TWI_119": //Nameless Valor — "Attach to a token unit."
      return everyone.filter(u => /_T\d/.test(u.cardId)).map(u => u.playId);
    case "ASH_181": //Mark My Words
      return everyone.filter(u => u.damage > 0).map(u => u.playId);

    // "Attach to a Jedi non-Vehicle unit."
    case "LOF_151": //Knight's Saber
      return everyone.filter(u => TraitContains(u.cardId, "Jedi", u.controller, u.playId)
        && !TraitContains(u.cardId, "Vehicle", u.controller, u.playId)).map(u => u.playId);

    // "Attach to a VEHICLE unit."
    case "JTL_120": //Dorsal Turret
    case "JTL_172": //Twin Laser Turret
    case "SOR_121": //Hardpoint Heavy Blaster
    case "SOR_214": //Smuggling Compartment
      return everyone.filter(u => TraitContains(u.cardId, "Vehicle", u.controller, u.playId)).map(u => u.playId);

    // "Attach to a friendly non-Vehicle unit."
    case "SHD_251": //The Mandalorian's Rifle
    case "LOF_140": //Darth Maul's Lightsaber
    case "LOF_201": //Qui-Gon Jinn's Lightsaber
      return friendly.filter(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId)).map(u => u.playId);

    // "Attach to a friendly unit."
    case "SHD_124": // Legal Authority
    case "SEC_069": // Nimble Prowess
    case "LOF_091": // Craving Power
      return friendly.map(u => u.playId);

    // "Attach to a Vehicle unit."
    case "SEC_227": // Special Modifications
      return everyone.filter(u => TraitContains(u.cardId, "Vehicle", u.controller, u.playId)).map(u => u.playId);

    // "Attach to a <uq> unit."
    case "SEC_104": // Figure of Unity
      return everyone.filter(u => CardIsUnique(u.cardId)).map(u => u.playId);

    // "Attach to a friendly unique unit."
    case "SEC_256": // Moral Authority
      return friendly.filter(u => CardIsUnique(u.cardId)).map(u => u.playId);

    // "Attach to a non-leader unit that costs 3 or less (and has no leader pilot)."
    // When attached: take control. Not eligible on units that have a leader as upgrade
    // because those become "Leader units."
    case "SOR_122": // Traitorous
      return everyone.filter(u => !IsLeaderUnit(u) && CardCost(u.cardId) <= 3).map(u => u.playId);

    // "Attach to a unit that costs 4 or less."
    case "TS26_79": // Underestimated
      return everyone.filter(u => (CardCost(u.cardId) ?? 0) <= 4).map(u => u.playId);

    // "Attach to a non-leader unit."
    case "SHD_053": //Second Chance
    case "IC27_150": // reprint of SHD_193
    case "SHD_193": //Frozen in Carbonite
    case "SHD_226": //Unrefusable Offer
    case "TWI_122": //Squad Support
    case "LAW_128": //Veiled Strength
    case "LAW_077": //Shadow of Stygeon Prime
      return everyone.filter(u => !IsLeaderUnit(u)).map(u => u.playId);

    // "Attach to a Force unit."
    case "LOF_051": //Jedi Holocron
    case "LOF_074": //Bolstered Endurance
    case "LOF_138": //Sith Holocron
    case "LOF_261": //Constructed Lightsaber
      return everyone.filter(u => TraitContains(u.cardId, "Force", u.controller, u.playId)).map(u => u.playId);

    default:
      return everyone.map(u => u.playId);
  }
}

/**
 * True if the given upgrade card is a Pilot upgrade. This is the SINGLE definition of "a Pilot
 * is on this unit" — every pilot-slot rule below reads it, so the three ways a Pilot can end up
 * attached all count:
 *   - a Pilot unit played via the Piloting keyword (has a piloting cost),
 *   - a Pilot leader deployed as an upgrade (Luke JTL_012, Asajj JTL_001, Kazuda JTL_018),
 *   - a Pilot leader ATTACHED by his own ability (Poe JTL_013) — he has neither a piloting cost
 *     nor a deploy threshold, so he is only recognisable by his Pilot trait. Missing him used to
 *     make a Vehicle carrying him read as pilotless.
 */
export function IsPilotUpgrade(cardId: string): boolean {
  return PilotingCost(cardId) >= 0
    || (CardIsLeader(cardId) && LeaderDeployPilotThreshold(cardId) !== null)
    // Any Pilot-trait card attached as an upgrade is a Pilot — a leader attached by its own ability
    // (Poe JTL_013), or a unit that attaches itself without Piloting (JTL_083 Pantoran Starship
    // Thief). Missing either made the Vehicle read as pilotless.
    // Deliberately asked of a bare cardId: this answers "is this a Pilot CARD", which is needed
    // before the card is in play (can it be played as a pilot, is it a pilot-shaped upgrade) and
    // where no owner exists. The different question — "does this unit have a Pilot ON it right
    // now" — is pilotCountOn, which is owner-aware so that a trait suppressed by HMW_108 The First
    // Legion really does leave the Vehicle pilotless.
    || TraitContains(cardId, "Pilot");
}

/**
 * How many Pilots are currently attached to a unit.
 *
 * Asks the TRAIT question, owner-aware, rather than "is this a Pilot card": "without a Pilot on
 * it" is about the Pilot trait, so a Pilot whose holder has lost that trait (HMW_108 The First
 * Legion naming "Pilot") stops counting and the Vehicle reads as pilotless. Every piloting-keyword
 * card and every leader that deploys as a Pilot prints the trait, so for an unsuppressed board
 * this is identical to the old card-id test.
 *
 * The holder is the UPGRADE's controller, not the host's — a stolen Vehicle wears a Pilot that
 * still belongs to the thief.
 */
function pilotCountOn(unit: {
  controller?: PlayerId;
  upgrades: Array<{ cardId: string; playId?: string; controller?: PlayerId; owner?: PlayerId }>;
}): number {
  return unit.upgrades.filter(upg => {
    const holder = upg.controller ?? upg.owner ?? unit.controller;
    return TraitContains(upg.cardId, "Pilot", holder, upg.playId);
  }).length;
}

/**
 * A token upgrade is a token card (generator gives tokens a `_T##` id) that is an Upgrade —
 * e.g. Experience (SOR_T01) and Shield (SOR_T02) tokens.
 */
export function IsTokenUpgrade(cardId: string): boolean {
  return /_T\d+$/.test(cardId) && CardType(cardId) === "Upgrade";
}

const maxPilotsByCardId: Record<string, number> = {
  "JTL_249": 2, //Millennium Falcon - Get Out And Push
};


function effectiveMaxPilots(unit: { cardId: string; upgrades: Array<{ cardId: string }> }): number {
  const base = maxPilotsByCardId[unit.cardId] ?? 1;
  const r2d2Aboard = unit.upgrades.some(upg => upg.cardId === "JTL_245"); //R2-D2 - Artooooooooo!
  return r2d2Aboard ? base + 1 : base;
}

/**
 * Friendly Vehicles with NO Pilot on them at all — the "...to a friendly Vehicle unit without a
 * Pilot on it" predicate used by ATTACH effects: Poe Dameron leader (JTL_013), Poe Dameron unit
 * (JTL_100) and L3-37 (JTL_049).
 *
 * Deliberately strict: the extra slots granted by the Millennium Falcon ("You may play or deploy
 * 1 additional Pilot on this unit") and by R2-D2 permit an additional PLAY or DEPLOY only. An
 * attach is neither, so a Falcon that already carries one Pilot still has a free slot yet is NOT
 * a legal attach target.
 */
export function PilotlessVehiclePlayIds(game: GameState, player: PlayerId, excludePlayId?: string): string[] {
  return pilotlessVehiclesIn(sideOf(game, player), excludePlayId);
}

/**
 * The same predicate on the OTHER side of the board — "...to an ENEMY Vehicle unit without a Pilot
 * on it" (JTL_213 Sidon Ithano). `player` is the one attaching, so the enemy is their opponent.
 */
export function PilotlessEnemyVehiclePlayIds(game: GameState, player: PlayerId): string[] {
  return pilotlessVehiclesIn(sideOf(game, player === 1 ? 2 : 1));
}

function sideOf(game: GameState, player: PlayerId) {
  const p = player === 1 ? game.player1 : game.player2;
  return [...p.groundArena, ...p.spaceArena];
}

function pilotlessVehiclesIn(
  units: ReturnType<typeof sideOf>,
  excludePlayId?: string,
): string[] {
  return units
    .filter(u => {
      if (u.playId === excludePlayId) return false;
      if (!TraitContains(u.cardId, "Vehicle", u.controller, u.playId)) return false;
      return pilotCountOn(u) === 0;
    })
    .map(u => u.playId);
}

/**
 * Where an upgrade already in play may be attached once `newController` controls it — "take
 * control of an upgrade and attach it to an eligible unit" (SHD_077 Evidence of the Crime). The
 * upgrade's own attach restriction is read for its NEW controller, and its current host is not
 * excluded: staying put is a legal choice. A Pilot needs a Vehicle with no Pilot on it (an attach,
 * so the strict PilotlessVehiclePlayIds reading), or its current host.
 */
export function UpgradeDestinationsOnControlChange(
  upgradeCardId: string,
  game: GameState,
  newController: PlayerId,
  currentHostPlayId: string,
): string[] {
  if (IsPilotUpgrade(upgradeCardId)) {
    return allUnits(game)
      .filter(u => u.playId === currentHostPlayId
        || (TraitContains(u.cardId, "Vehicle", u.controller, u.playId) && pilotCountOn(u) === 0))
      .map(u => u.playId);
  }
  return UpgradeEligibleTargets(upgradeCardId, game, newController);
}

/**
 * JTL_083 Pantoran Starship Thief — "a Fighter or Transport unit without a Pilot on it", on either
 * side of the board.
 */
export function PilotlessFighterOrTransportPlayIds(game: GameState): string[] {
  return allUnits(game)
    .filter(u =>
      (TraitContains(u.cardId, "Fighter", u.controller, u.playId) || TraitContains(u.cardId, "Transport", u.controller, u.playId))
      && pilotCountOn(u) === 0)
    .map(u => u.playId);
}

export function PilotingEligibleVehicles(
  game: GameState,
  player: PlayerId,
  /** The pilot about to be attached. R2-D2 brings his own slot, so he may board a full Vehicle. */
  incomingPilotCardId?: string,
): string[] {
  const p = player === 1 ? game.player1 : game.player2;
  const friendly = [...p.groundArena, ...p.spaceArena];
  return friendly
    .filter(u => {
      if (!TraitContains(u.cardId, "Vehicle", u.controller, u.playId)) return false;
      // R2-D2 (JTL_245): "This upgrade can be played on a friendly Vehicle unit with a Pilot on
      // it." He grants the extra slot he occupies, so his own arrival must not be blocked by a
      // Vehicle already being at its pilot limit.
      const incomingR2 = incomingPilotCardId === "JTL_245"
        && !u.upgrades.some(upg => upg.cardId === "JTL_245");
      return pilotCountOn(u) < effectiveMaxPilots(u) + (incomingR2 ? 1 : 0);
    })
    .map(u => u.playId);
}
