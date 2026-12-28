import { GetCurrentEffectsForPlayer, GetGameState, GetPlayer, GetPlayIdForUniqueUnitInPlay, GetResources, GetUnitInPlay, GetUnitsForPlayer, HasTheForce, IsCoordinateActive, PlayerHasUnitWithAspectInPlay, PlayerHasUnitWithTraitInPlay, TraitContains , ImperialUnitInDiscardHasKeyword , FriendlyLeaderUnitCount, KeywordsRemoved } from "@/server/engine/core-functions";
import { PlayerId, Zones } from "@/lib/engine/core-models";
import { CardCost, CardTitle, CardType } from "@/server/engine/card-db/generated";
import { EnemyUnitsLoseAmbushAndSupport } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { CardIsUnique } from "@/server/engine/card-db/generated";
import { Unit } from "@/server/engine/unit";

export function HasAmbush(cardId: string, playId?: string, playedFrom?: Zones, player?: PlayerId, isRecursion = false): boolean
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  if (cardId == "TWI_116") return false; //Clone - Prevent bugs related to ECL and Timely.

  // ASH_068 Domesticated Loth-Cat — "Enemy units lose Ambush and Support." Checked before any
  // grant below (including self-Ambush, which ignores effects entirely).
  if (player && EnemyUnitsLoseAmbushAndSupport(player)) return false;

  if (player && playId) {
    const otherPlayer = player == 1 ? 2 : 1;
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasAmbush");
    if(unit.LostAbilities()) return false;

    for (const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if (currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) continue;
      switch(currentEffect.cardId) {
        case "SOR_022"://Energy Conversion Lab (ECL
        case "SHD_129"://Timely Intervention
        case "SHD_220"://Fennec Shand
        case "SHD_016"://Fennec Shand Leader / Leader unit
        case "SEC_109"://Diplomatic Envoy — the next unit played after its disclose, this phase
        case "HMW_018"://The Warrior Leader — unit played by her Action gains Ambush this phase
        case "SEC_007"://Dryden Vos Leader — unit played by his Action gains Ambush this phase
        case "LAW_015"://Jabba the Hutt (deployed) — unit played with a Credit gains Ambush this phase
        case "LOF_220"://Shien Flurry
        case "LOF_180"://Deceptive Shade
          return true;
        default: break;
      }
    }

    const units = GetUnitsForPlayer(player);
    for(const u of units){
      if (Unit.FromInterface(u).LostAbilities()) continue;
      switch(u.cardId) {
        case "SOR_079"://Admiral Piett
          if(CardCost(cardId) >= 6 && CardType(cardId) === "Unit") return true;
          break;
        case "SOR_100"://Wedge Antilles
          if(TraitContains(cardId, "Vehicle", player)) return true;
          break;
        case "SHD_188"://4-LOM
          if(CardTitle(cardId) === "Zuckuss") return true;
          break;
        case "IC27_067"://Darth Vader (Useless to Resist) — "Each other friendly unit gains Ambush."
          if(u.playId !== playId && !Unit.FromInterface(u).LostAbilities()) return true;
          break;
        default: break;
      }
    }

    switch (cardId) {
      //conditional ambush
      case "TS26_75"://Jango Fett — while an enemy unit has attacked your base this phase
        return (GetGameState()?.roundState.unitsAttackedThisPhase ?? []).some(a => a.fromPlayer !== player && a.attackedBasePlayer === player);
      case "ASH_098"://AT-ST Raider — while you control ANOTHER NON-UNIQUE unit
        return GetUnitsForPlayer(player).some(u => u.playId !== playId && !CardIsUnique(u.cardId));
      case "ASH_113"://Mandalorian Flagship — while you control a leader unit
        return FriendlyLeaderUnitCount(player) > 0;
      case "ASH_008"://Moff Gideon (deployed) — gains this keyword if an Imperial unit in
                     //your discard pile has it. Printed keywords only.
        return ImperialUnitInDiscardHasKeyword(player, c => HasAmbush(c));
      case "SOR_114"://Escort Skiff
        return PlayerHasUnitWithAspectInPlay(player, "Command", true, playId);
      case "SOR_249"://Frontier AT-RT
        return PlayerHasUnitWithTraitInPlay(player, "Vehicle", true, playId);
      case "JTL_249"://Millennium Falcon
        return playedFrom === "Hand";
      case "SHD_204"://Millennium Falcon (Lando's Pride) — "If you play this unit from your hand, it gains Ambush."
        if (playedFrom === "Hand") return true;
        break;
      case "HMW_257"://Ewok Archers — "While you control another unit that costs 3 or less"
        return units.some(u => u.playId !== playId && (CardCost(u.cardId) ?? 0) <= 3);
      case "HMW_131"://Soaring Can-Cell — "While you control a Kashyyyk base"
        return TraitContains(GetPlayer(GetGameState(), player).base.cardId, "Kashyyyk", player);
      case "HMW_118"://Ryyk Blademaster — "while you control 6 or more resources"; control, not ready
        return GetResources(player).length >= 6;
      case "TWI_106"://Coruscant Guard
        return IsCoordinateActive(player);
      case "TWI_081"://Droid Commando
        return PlayerHasUnitWithTraitInPlay(player, "Separatist", true, playId);
      case "TWI_194"://Ahsoka Tano
        return units.length < GetUnitsForPlayer(otherPlayer).length;
      case "LOF_118"://Terentatek
        return PlayerHasUnitWithTraitInPlay(otherPlayer, "Force");
      case "LOF_231"://Darth Tyranus
        return HasTheForce(player);
      case "LOF_105"://Oppo Rancisis
        if(isRecursion) return false; //Prevent recursion
        for(const u of units) {
          if(u.playId === playId) continue;
          if(HasAmbush(u.cardId, u.playId, playedFrom, player, true)) return true;
        }
        break;
      default: break;
    }
  }

  switch(cardId)
  {
    case "LAW_219"://Anakin's Podracer
    case "LAW_240"://Milodon Rider
    case "LAW_252"://Fett's Firespray
    case "IC27_173": // reprint of TWI_214
    case "IC27_086"://Enfys Nest - No More!
    case "SOR_213"://Syndicate Lackeys
    case "SOR_117"://Mercenary Company
    case "SOR_195"://Auzituck Liberator Gunship
    case "SOR_101"://Rogue Squadron Skirmisher
    case "SOR_149"://Mace Windu - Party Crasher
    case "SOR_182"://Bossk (Deadly Stalker)
    case "SOR_115"://Agent Kallus
    case "SOR_244"://Snowspeeder
    case "SOR_183"://Bounty Hunter Crew
    case "SOR_198"://Han Solo - Reluctant Hero
    case "SOR_087"://Darth Vader - Commanding the First Legion
    case "SHD_100"://Modded Cohort
    case "SHD_216"://Chain Code Collector
    case "SHD_220"://Fennec Shand
    case "SHD_090"://Maul
    case "SHD_102"://The Marauder
    case "SHD_210"://Cloud-Rider
    case "SHD_219"://Enfys Nest
    case "SHD_188"://4-LOM
    case "SHD_119"://Weequay Pirate Gang
    case "SHD_122"://Arquitens Assault Cruiser
    case "SHD_121"://Mercenary Company
    case "TWI_214"://Hidden Sharpshooter
    case "TWI_242"://Phase II Clone Trooper
    case "LAW_079"://K-2SO
    case "LAW_084"://Krrsantan (Hit and Run)
    case "LAW_095"://Finn (Looking Closer)
    case "LAW_148"://Smuggler's YT-2400
    case "TS26_77"://Deployed Droideka
    case "TWI_112"://Subjugating Starfighter
    case "TWI_118"://Gor
    case "TWI_196"://Plo Koon
    case "JTL_096"://Blue Leader
    case "JTL_204"://Home One
    case "JTL_203"://Han Solo - Has His Moments
    case "JTL_087"://TIE Ambush Squadron
    case "SEC_204"://Blue Ace
    case "JTL_198"://Fireball
    case "JTL_216"://Contracted Hunter
    case "JTL_214"://X-34 Landspeeder
    case "JTL_225"://Corporate Light Cruiser
    case "JTL_112"://Eager Escort Fighter
    case "JTL_105"://The Starhawk
    case "JTL_259"://Retrofitted Airspeeder
    case "LOF_200"://Qui-Gon Jinn unit
    case "LOF_199"://Depa Billaba
    case "LOF_113"://Jedi Temple Guards
    case "LOF_088"://Eye of Sion
    case "LOF_089"://Supremacy
    case "LOF_210"://Charging Phillak
    case "LOF_257"://Kowakian Monkey-Lizard
    case "LOF_208"://Mysterious Hermit
    case "LOF_087"://Eighth Brother
    case "SEC_087"://Dedra Meero
    case "SEC_209"://The Mandalorian
    case "SEC_088"://First Light (Threatening Elegance)
    case "LAW_086"://The Stranger
    case "TS26_55"://Jedi General
    case "LAW_078"://Sabine Wren - Spectre Five
    case "LAW_081"://Sullustan Sapper
    case "LAW_135"://Pirate Snub Fighter
    case "LAW_239"://Guild Ambush Team
    case "LAW_255"://Circuit Challenger
    case "ASH_106"://Pathfinder Sergeant
    case "IC27_091": // reprint of ASH_129
    case "ASH_129"://Defenders of the Forest
    case "ASH_192"://Fennec Shand
    case "ASH_194"://Snub Fighter Squadron
    case "ASH_206"://Kelleran Beq
    case "ASH_207"://Heroic Purrgil
    case "TS26_29"://Ziton Moj (Sowing Chaos)
    case "HMW_018"://The Warrior (Deft Duelist) Leader Unit
    case "HMW_055"://Mae - Kill the Dream
    case "HMW_146"://Outer Rim Garrison
    case "HMW_225"://Boba Fett (Family Found)
    case "TWI_117"://Baktoid Spider Droid
    case "SEC_100"://Dressellian Commandos
    case "HMW_143"://Banking Clan Warship
    case "HMW_198"://Treacherous Pyke
    case "HMW_201"://Sandtrooper Squad
    case "HMW_220"://Clever Trapper
    case "SEC_121"://Shadow Crawler
    case "SEC_222"://Loan Shark
    case "TS26_17"://Rush Clovis - Trapped by Authority
    case "IC27_067"://Darth Vader - Useless to Resist
    case "IC27_081"://Mace Windu - Dropping By
    case "IC27_142"://Greedo - Big-Timer
    case "IC27_144"://Jango Fett - Straight Shooter
      return true;
  }
  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
        && playId !== theGhostPlayId
        && HasAmbush("JTL_053", theGhostPlayId, playedFrom, player))
      return true;
  }

  return false;
}