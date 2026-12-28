import {BaseHasTrait, GetCurrentEffectsForPlayer, GetPlayIdForUniqueUnitInPlay, GetUnitsForPlayer, ImperialUnitInDiscardHasKeyword, KeywordsRemoved, LeaderAbilitiesIgnored, PlayerHasUnitWithAspectInPlay, TraitContains} from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";

export function HasShielded(cardId: string, playId?: string, player?: PlayerId, isRecursion = false): boolean
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  // ASH_006 Sabine Wren — "the NEXT unit you play this phase gains Shielded for this phase." The
  // marker sits on the PLAYER; it is consumed when that unit is played (see completePlayCard), so
  // by the time this is asked the unit either carries its own per-unit grant or nothing.
  if (player && playId && GetCurrentEffectsForPlayer(player).some(
    e => e.cardId === "ASH_006_shielded" && e.targetPlayId === playId,
  )) return true;

  if (player && playId) {
    for(const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if(currentEffect.cardId == "JTL_047_Shielded" && TraitContains(cardId, "Vehicle", player)) return true;//Admiral Yularen - Fleet Coordinator
    }

    const otherPlayer = player == 1 ? 2 : 1;
    const units = GetUnitsForPlayer(player);
    const theirUnits = GetUnitsForPlayer(otherPlayer);
    switch (cardId) {
      //conditional shielded
      case "ASH_008"://Moff Gideon (deployed) — gains this keyword if an Imperial unit in
                     //your discard pile has it. Printed keywords only.
        return ImperialUnitInDiscardHasKeyword(player, c => HasShielded(c));
      case "SHD_212"://Privateer Scyk
        return PlayerHasUnitWithAspectInPlay(player, "Cunning", true, playId);
      case "SHD_186"://Hunter of the Haxion Brood
        return theirUnits.some(u => u.HasBounty());
      case "LOF_105"://Oppo Rancisis
        if(isRecursion) return false; //Prevent recursion
        for(const u of units) {
          if(u.playId === playId) continue;
          if(HasShielded(u.cardId, u.playId, player, true)) return true;
        }
      break;
    }
  }

  // HMW_084 Gunga City Guard — "While you control another Gungan unit or a Naboo base, this unit gains Shielded."
  if (cardId === "HMW_084" && player
      && (BaseHasTrait(player, "Naboo")
        || GetUnitsForPlayer(player).some(u => u.playId !== playId && TraitContains(u.cardId, "Gungan", player, u.playId)))) {
    return true;
  }

  switch(cardId)
  {
    //leaders when deployed
    case "SOR_002"://Iden Versio (SOR) Leader Unit
    case "LOF_004"://Kanan Jarrus (LOF) Leader Unit
    case "SOR_011"://Grand Inquisitor Leader Unit
    case "HMW_005"://Jar Jar Binks Leader Unit
    case "LAW_016"://The Client Leader Unit
    case "HMW_016"://Maul (Old Master) Leader Unit
        return !LeaderAbilitiesIgnored();
    //Spark of Rebellion
    case "SHD_066"://Cargo Juggernaut
    case "HMW_210"://Sol - Compassionate Guardian
    case "SOR_207"://Crafty Smuggler
    case "SOR_064"://Wilderness Fighter
    case "SOR_180"://Seventh Fleet Defender
    case "SOR_068"://Cargo Juggernaut
    case "SOR_050"://The Ghost
    case "SOR_038"://Count Dooku (Darth Tyranus)
    case "SOR_085"://Rukh
    case "SOR_185"://Chimaera
    case "LAW_087"://Jango Fett - Wily Mercenary
    case "IC27_139": // reprint of SOR_177
    case "SOR_177"://Bib Fortuna
    case "IC27_157"://The Mandalorian - From the Shadows
      return true;
    //Shadows of the Galaxy
    case "SHD_185"://Doctor Evazan
    case "SHD_043"://Village Protectors
    case "SHD_031"://The Client
    case "SHD_045"://Rose Tico
    case "SHD_192"://Dryden Vos
    case "SHD_240"://Hutt's Henchman
    case "SHD_034"://Supercommando Squad
    case "JTL_189"://Boba Fett (Feared Bounty Hunter)
      return true;
    //Jump to Lightspeed
    case "JTL_032"://Director Krennic
    case "JTL_242"://Shuttle ST-149
    case "JTL_054"://Gold Leader
    case "JTL_009"://Boba Fett
    case "JTL_036"://Iden Versio
    case "JTL_190"://Techno Union Transport
    case "JTL_065"://Outer Rim Outlaws
    case "JTL_056"://Hondo Ohnaka
      return true;
    //Legends of the Force
    case "LOF_190"://Anakin Skywalker Child LOF
    case "LOF_231"://Darth Tyranus
    case "LOF_183"://Shin Hati
    case "LOF_048"://Itinerant Warrior
    case "LOF_073"://Mythosaur
    case "LOF_247"://Gungan Warrior
    case "LOF_061"://Secretive Sage
    case "LOF_062"://Axe Woves
    case "LOF_214"://Sorcerers of Tund
    case "LOF_014"://Grand Inquisitor (deployed leader) — Shielded
      return true;

    case "LAW_032"://Cad Bane (Now It's My Turn)
    case "LAW_037"://Han Solo (Hibernation Sick)
    case "LAW_038"://Lepi Lookout
    case "LAW_042"://IG-88
    case "LAW_118"://Droid Laser Turret
    case "LAW_122"://Shielded Hauler
    case "LAW_211"://Black Sun Patroller
    case "ASH_029"://Scorpenek Annihilator Droid
    case "ASH_048"://Imperial Armored Commando
    case "ASH_062"://The Mandalorian - Devoted Rescuer
    case "ASH_064"://The Armorer - Secrecy is Our Survival
    case "ASH_069"://Noti Nomad
    case "ASH_193"://Emperor's Champion
    case "ASH_208"://Sabine Wren (I Learned the Hard Way)
    case "ASH_243"://Darth Vader (Meet Your Destiny)
    case "ASH_T01"://Mandalorian token
    case "TS26_73"://Moralo Eval
    case "HMW_055"://Mae - Kill the Dream
    case "HMW_066"://Carrion Spike - Harbinger of Tyranny
    case "IC27_040"://Rose Tico - In the Fight
    case "HMW_213"://Tribubble Bongo Sub
    case "ASH_212"://Peli Motto
    case "HMW_254"://Captain Tarpals - Grand Army Captain
    case "IC27_041"://Captain Rex - Staunch Advocate
    case "IC27_163"://Bo-Katan Kryze - Right Place, Right Time
    case "IC27_029"://Chimaera - Grand Admiral's Might
      return true;

    default: break;
  }
  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
        && playId !== theGhostPlayId
        && HasShielded("JTL_053", theGhostPlayId, player))
      return true;
  }

  return false;
}
