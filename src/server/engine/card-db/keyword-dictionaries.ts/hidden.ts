import { BaseHasTrait, GetCurrentEffectsForPlayer, GetPlayIdForUniqueUnitInPlay, GetUnitInPlay, GetUnitsForPlayer, LeaderAbilitiesIgnored, TraitContains, ImperialUnitInDiscardHasKeyword, KeywordsRemoved } from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";
import { Unit } from "@/server/engine/unit";
import { CardIsUnique } from "@/server/engine/card-db/generated";

export function HasHidden(cardId: string, playId?: string, player?: PlayerId, isRecursion = false): boolean
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  if (player && playId) {
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasHidden");
    if (unit.LostAbilities()) return false;

  for(const currentEffect of GetCurrentEffectsForPlayer(player)) {
    if(currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) continue;
    //Check if ongoing effects prevent hidden
    switch(currentEffect.cardId) {
    case "LOF_209": //Tusken Tracker
        return false;
      default: break;
    }
    //Check if ongoing effects grant hidden
    switch(currentEffect.cardId) {
      case "LOF_010"://Third Sister Leader
      case "LOF_225"://Three Lessons
        return true;
      default: break;
    }
  }
  //other allies that grant hidden
  const units = GetUnitsForPlayer(player);
  for(const u of units)
  {
    if (Unit.FromInterface(u).LostAbilities()) continue;
    switch(u.cardId) {
      case "LOF_132"://Grand Inquisitor LOF
        if(TraitContains(u.cardId, "Inquisitor", player)) return true;
        break;
      case "ASH_177": // Onyx Cinder — "Other friendly units gain Hidden."
      case "SEC_203": // Tala Durith — "Each other friendly unit gains Hidden."
        if (u.playId !== playId && !Unit.FromInterface(u).LostAbilities()) return true;
        break;
      case "HMW_162"://Teebo — "Other friendly Ewok units gain Hidden."
        if (u.playId !== playId && TraitContains(cardId, "Ewok", player, playId)
            && !Unit.FromInterface(u).LostAbilities()) return true;
        break;
      default: break;
    }
  }
  //conditional hidden
  switch (cardId) {
    case "HMW_176"://Village Troublemaker — "While you control an Endor base" (Saboteur too)
      return player !== undefined && BaseHasTrait(player, "Endor");
    case "HMW_104"://Garnac — "While an opponent controls a <uq> unit, this unit gains Hidden."
      return player !== undefined && GetUnitsForPlayer(player === 1 ? 2 : 1).some(u => CardIsUnique(u.cardId));
    case "ASH_008"://Moff Gideon (deployed) — gains Hidden if an Imperial unit in your discard
                   //pile has it. Printed keywords only.
      return player !== undefined && ImperialUnitInDiscardHasKeyword(player, c => HasHidden(c));
    case "LOF_105"://Oppo Rancisis
      if(isRecursion) return false; //Prevent recursion
      for(const u of units) {
        if(u.cardId == cardId) continue;
        if(HasHidden(u.cardId, u.playId, player, true)) return true;
      }
      break;
    }
  }

  switch(cardId) {
    case "ASH_118"://8D8
    case "ASH_160"://Kachirho Militia
    case "ASH_177"://Onyx Cinder
    case "LAW_216"://Jabba's Rancor
    case "SEC_187"://General Grievous
    case "ASH_125": // Stolen Eta Shuttle
    case "ASH_178": // Knobby White Ice Spider
    case "TS26_19"://Coleman Trebor
    case "TS26_13"://Darth Sidious
    //Legends of the Force
    case "LOF_190"://Anakin Skywalker Child
    case "LOF_246"://Grogu
    case "LOF_161"://Tuk'ata
    case "LOF_228"://Forged Starfighter
    case "LOF_143"://Attuned Fyrnock
    case "LOF_154"://Witch of the Mist
    case "LOF_107"://Village Tender
    case "LOF_179"://Aurra Sing
    case "LOF_088"://Eye of Sion
    case "LOF_183"://Shin Hati
    case "LOF_185"://Baylan Skoll
    case "LOF_211"://Dooku
    case "LOF_191"://BD-1
    case "LOF_181"://Banking Clan Shuttle
    case "LOF_210"://Charging Phillak
    case "LOF_245"://Vupltex
    case "LOF_132"://Grand Inquisitor LOF
    case "LOF_159"://Jedi In Hiding
      return true;
    case "LOF_010"://Third Sister Leader Unit
    case "TS26_07"://Asajj Ventress (Ambitious Apprentice) Leader Unit
      return !LeaderAbilitiesIgnored();

    //Secrets of Power
    case "SEC_201"://Anakin Skywalker
    case "SEC_225"://Synara San (Harboring a Secret)
    case "SEC_148"://Karis Nemik
    case "SEC_221"://Unruly Astromech
    case "SEC_238"://Sith Assassin
      return true;

    case "LAW_082"://Urrr'k
    case "LAW_185"://Ben Solo (Facing the Light)
    case "LAW_160"://Hidden Hunters
    case "LAW_188"://Savareen Survivor
    case "LAW_209"://Nihil Stormsower
    case "LAW_220"://Wookiee Guerilla
    case "LAW_260"://Seasoned Tracker
    case "ASH_166"://Ewok Warrior
    case "ASH_213"://Womp Rat
    case "TS26_78"://Barriss Offee
    case "HMW_011"://Darth Sidious (deployed leader unit)
    case "HMW_002"://Maz Kanata (deployed leader unit)
    case "ASH_225"://Tatooine Sand Beast
    case "ASH_244"://Remnant Trooper Corps
    case "IC27_089"://Maz Kanata - It Calls to You
    case "HMW_134"://Zam Wesell - Not What She Seems
    case "HMW_056"://Yoda - Trickster in Exile
    case "HMW_183"://Nightsister Prodigy
    case "HMW_187"://Dathomiri Rancor
    case "HMW_229"://Lurking Wampa
    case "HMW_214"://Phee Genoa (Liberator of Ancient Wonders)
    case "HMW_233"://Awakened Exogorth
    case "SEC_138"://Enforcer Squadron
    case "SEC_146"://Rebellious Functionary
    case "SEC_217"://Zenuas Shadow Fighter
    case "TS26_21"://Gar Saxon - Sundari Pillager
    case "TS26_65"://Bo-Katan Kryze - The Lawless
    case "TS26_74"://Pre Vizsla - For Mandalore!
    case "ASH_249"://Covert Veteran
    case "IC27_112": // reprint of SEC_146
    case "IC27_062"://Admiral Motti - Conan in Command
    case "IC27_114"://Cassian Andor - Blending In
    case "IC27_141": // reprint of LOF_181
    case "IC27_106"://Kylo Ren - Relentless
    case "IC27_107"://Aurra Sing - Getting Even
    case "ASH_255"://Anakin Skywalker - You Were Right About Me
    case "HMW_162"://Teebo - Striped Hunter
    case "HMW_200"://Rish Loo - Traitorous Minister
    case "LAW_063"://L3-37 - Radical Instigator
      return true;
    default: break;
  }

  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
        && playId !== theGhostPlayId
        && HasHidden("JTL_053", theGhostPlayId, player))
      return true;
  }

  return false;
}