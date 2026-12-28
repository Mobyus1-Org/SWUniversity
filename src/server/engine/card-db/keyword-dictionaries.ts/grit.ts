import { UpgradeBlanked } from "@/server/engine/named-cards";
import { GetGame } from "@/server/engine/core-functions";
import { GetGameState, GetPlayer, GetCurrentEffectsForPlayer, GetPlayIdForUniqueUnitInPlay, GetUnitInPlay, GetUnitsForPlayer, HasTheForce, IsCoordinateActive, TraitContains , ImperialUnitInDiscardHasKeyword, KeywordsRemoved } from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";
import { SupportGrantedCardId } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { Unit } from "@/server/engine/unit";
import { CardAspects } from "@/server/engine/card-db/generated";

export function HasGrit(cardId: string, playId?: string, player?: PlayerId, isRecursion = false): boolean
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  if (player && playId) {
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasGrit");
    if (unit.LostAbilities()) return unit.upgrades.some(u => u.cardId === "LOF_054");//Exiled From The Force
    //Support: the attacker has gained the supporting unit's keywords for this attack.
    const supported = SupportGrantedCardId(playId, player);
    if (supported && HasGrit(supported)) return true;
    if (!unit.IsLeader()) {
      const units = GetUnitsForPlayer(player);
      for (const u of units) {
        if (Unit.FromInterface(u).LostAbilities()) continue;
        switch (u.cardId) {
          case "SHD_036"://First Light - Headquarters of the Crimson Dawn
            if (!Unit.FromInterface(u).LostAbilities()) return true;
            break;
          default:
            break;
        }
      }
    }
    // HMW_006 Omega (deployed) — "Other friendly Heroism units gain Grit." Board-wide from a unit,
    // and outside the non-leader block above: a friendly Heroism LEADER unit benefits too.
    if (CardAspects(cardId).includes("Heroism") && GetUnitsForPlayer(player).some(
      u => u.cardId === "HMW_006" && u.playId !== playId && !Unit.FromInterface(u).LostAbilities(),
    )) return true;
    const upgrades = unit.upgrades;
    for(const u of upgrades) {
      if (UpgradeBlanked(GetGame()?.currentGameState, u, unit)) continue;
      switch(u.cardId) {
        case "JTL_001"://Asajj - I Work Alone
        case "JTL_034"://Interceptor Ace
        case "JTL_050"://Phantom II
        case "SEC_054"://Exiled From The Force
        case "LAW_128"://Veiled Strength
          return true;
        case "JTL_150"://Biggs Darklighter
          if(TraitContains(cardId, "Speeder", player)) return true;
          break;
        case "HMW_191"://Hunter's Instinct — only a Creature
          if(TraitContains(cardId, "Creature", player, playId)) return true;
          break;
        case "LOF_238"://Darth Revan's Lightsabers (yes there are two of them in one card)
          if(TraitContains(cardId, "Sith", player)) return true;
          break;
        default: break;
      }
    }

    for(const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if(currentEffect.cardId ===  "JTL_047_Grit" && TraitContains(cardId, "Vehicle", player)) return true;//Admiral Yularen - Fleet Coordinator
      if(currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) continue;
      switch(currentEffect.cardId) {
        case "TWI_172": return true;//Grim Resolve
        case "HMW_243": return true;//Sun Fac — for this phase
        case "HMW_006": return true;//Omega leader Action — for this attack
        default: break;
      }
    }
    const units = GetUnitsForPlayer(player);
    switch(cardId) {
      //conditional grit
      case "ASH_008"://Moff Gideon (deployed) — gains this keyword if an Imperial unit in
                     //your discard pile has it. Printed keywords only.
        return ImperialUnitInDiscardHasKeyword(player, c => HasGrit(c));
      case "TWI_050"://Luminara Unduli
        return IsCoordinateActive(player);
      case "LOF_050"://Plo Koon
        return HasTheForce(player);
      case "LOF_105": //Oppo Rancisis
        if (isRecursion) return false; //Prevent recursion
        for(const unit of units) {
          if(unit.playId === playId) continue;
          if(HasGrit(unit.cardId, unit.playId, player, true)) return true;
        }
        break;
      case "SEC_029": //Zam Wesell - Inconspicuous Assassin
        return unit.upgrades.length > 0;
      case "HMW_090": //Opee Sea Killer — "While you control a Naboo base, this unit gains Grit."
        return TraitContains(GetPlayer(GetGameState(), player).base.cardId, "Naboo", player);
      default: break;
    }
  }

  switch(cardId)
  {
    case "TS26_39": // Captain Vaughn
    case "TS26_20": // 501st Veteran
    case "TS26_67": // Ruping Rider
    case "ASH_082": // Trexler Armored Marauder
    case "SOR_148"://Guerilla Attack Pod
    case "SOR_032"://Scout Bike Pursuer
    case "SOR_165"://Occupier Siege Tank
    case "SOR_065"://Baze Malbus - Temple Guardian
    case "SOR_067"://Rugged Survivors
    case "SOR_003"://Chewbacca - Walking Carpet
    case "SHD_136"://Death Watch Loyalist
    case "SHD_027"://Hylobon Enforcer
    case "HMW_166"://Gungi
    case "HMW_182"://Arena Nexu
    case "SHD_048"://Gentle Giant
    case "SHD_171"://Covetous Rivals
    case "SHD_061"://Wroshyr Tree Tender
    case "SHD_033"://Synara San - Loyal to Kragan
    case "ASH_060"://Cobb Vanth
    case "HMW_078"://Qui-Gon Jinn
    case "SHD_036"://First Light (Headquarters of the Crimson Dawn)
    case "SHD_002"://Qi'Ra Leader Unit
    case "SHD_249"://Wookiee Warrior
    case "SHD_146"://Heroic Renegade
    case "SHD_050"://Chewbacca Pykesbane
    case "TWI_044"://Kashyyyk Defender
    case "TWI_231"://Dwarf Spider Droid
    case "TWI_036"://Devastating Gunship
    case "JTL_001"://Asajj Leader Unit
    case "JTL_061"://Royal Security Fighter
    case "JTL_034"://Interceptor Ace
    case "JTL_050"://Phantom II
    case "JTL_167"://Occupier Siege Tank
    case "LOF_038"://Pong Krell
    case "LOF_232"://Sandtrooper Cavalry
    case "SEC_031"://Nute Gunray - Escaping Justice
    case "SEC_057"://Lobot - Cloud City Coordinator
    case "SEC_058"://Lost Jedi
    case "SEC_068"://Lando Calrissian - Trust Me
    case "SEC_143"://The Elite Squad - Neutralizing Insurgents
    case "SEC_166"://Republic Aurek Starfighter
    case "LAW_060"://Quarren Contractor
    case "LAW_086"://The Stranger - No Survivors
    case "LAW_123"://Syndicate Security
    case "ASH_147"://The Cyborg Mech
    case "ASH_074"://Mos Eisley Modifier
    case "ASH_145"://Praetorian Elite
    case "ASH_175"://Wookiee Chieftain
    case "HMW_055"://Mae - Kill the Dream
    case "HMW_069"://Imperial Venator
    case "HMW_076"://Yanna - Sanctuary Elder
    case "HMW_179"://Feisty Blurrg
    case "HMW_094"://Sando Aqua Monster
    case "TS26_65"://Bo-Katan Kryze - The Lawless
      return true;
    default: break;
  }
  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
        && playId !== theGhostPlayId
        && HasGrit("JTL_053", theGhostPlayId, player))
      return true;
  }

  return false;
}