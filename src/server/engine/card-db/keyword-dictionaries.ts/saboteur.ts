import { UpgradeBlanked } from "@/server/engine/named-cards";
import { GetGame } from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";
import { BaseHasTrait, BD1GrantActive, GetCurrentEffectsForPlayer, GetHand, GetPlayIdForUniqueUnitInPlay, GetUnitInPlay, GetUnitsForPlayer, IsCoordinateActive, PlayerHasUnitWithTraitInPlay, TraitContains, UnitWasDefeatedThisPhase , ImperialUnitInDiscardHasKeyword, KeywordsRemoved } from "@/server/engine/core-functions";
import { CardTitle } from "@/server/engine/card-db/generated";
import { SupportGrantedCardId } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { Unit } from "@/server/engine/unit";

export function HasSaboteur(cardId: string, playId?: string, player?: PlayerId, isRecursion = false): boolean
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  if (player && playId) {
    const otherPlayer = player == 1 ? 2 : 1;
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasSaboteur");
    if (unit.LostAbilities()) return false;
    //Support: the attacker has gained the supporting unit's keywords for this attack.
    const supported = SupportGrantedCardId(playId, player);
    if (supported && HasSaboteur(supported)) return true;

    // LAW_233 Galen Erso: enemy units (of Galen's controller) gain Saboteur.
    if (GetPlayIdForUniqueUnitInPlay("LAW_233", otherPlayer) !== "0") return true;

    for(const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if(currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) continue;

      switch(currentEffect.cardId) {
        case "SHD_230": return true;//Swoop Down
        case "SOR_168": return true;//Precision Fire
        case "LAW_202": return true;//Commence the Festivities
        case "IC27_123": return true;//Jyn Erso (Her Father's Revenge) — for this phase
        case "IC27_176": // reprint of TWI_224
        case "TWI_224": return true;//Breaking In
        case "TWI_249": return true;//Heroes on Both Sides
        case "HMW_225": return true;//Boba Fett (Family Found) — an entering Ambush unit, this phase
        case "SEC_202": return true;//Rebel Propagandist — the chosen unit, this phase
        //Jump to Lightspeed
        case "JTL_077": return false;//In The Heat of Battle
        case "JTL_015": return true;//Rio Durant leader
        //Legends of the Force
        case "LOF_191": if (BD1GrantActive(currentEffect)) return true; break;//BD-1 — only while BD-1 is in play
        case "LOF_152": //Focus Determines Reality
          return TraitContains(cardId, "Force", player);
        default: break;
      }
    }
    const upgrades = unit.upgrades;
    for(const u of upgrades)
    {
      if (UpgradeBlanked(GetGame()?.currentGameState, u, unit)) continue;
      switch(u.cardId) {
        case "IC27_133": // reprint of SOR_166
        case "SOR_166"://Infiltrator's Skill
        case "JTL_015"://Rio Durant
        case "LOF_215"://Ascension Cable
          return true;
        default: break;
      }
    }
    const units = GetUnitsForPlayer(player);
    for(const u of units)
    {
      if (Unit.FromInterface(u).LostAbilities()) continue;
      switch(u.cardId)
      {
        case "SHD_190"://Zuckuss
          if(CardTitle(cardId) == "4-LOM") return true;
          break;
        case "IC27_160"://Tantive IV — each other friendly Rebel unit gains Saboteur
          if (u.playId !== playId && TraitContains(cardId, "Rebel", player, playId)
              && !Unit.FromInterface(u).LostAbilities()) return true;
          break;
        default: break;
      }
    }

    //conditional saboteur
    switch (cardId) {
      case "ASH_008"://Moff Gideon (deployed) — gains this keyword if an Imperial unit in
                     //your discard pile has it. Printed keywords only.
        return ImperialUnitInDiscardHasKeyword(player, c => HasSaboteur(c));
      case "TWI_243"://Republic Commando
        return IsCoordinateActive(player);
      case "HMW_176"://Village Troublemaker — "While you control an Endor base" (Hidden too)
        return BaseHasTrait(player, "Endor");
      case "TWI_010"://Pre Viszla - Pursuing The Throne
        return GetHand(player).length >= 3;
        break;
      case "TWI_130"://Bo-Katan Kryze - Death Watch Lieutenant
        return PlayerHasUnitWithTraitInPlay(player, "Mandalorian", true, playId);
      case "TWI_143"://Jyn Erso - Stardust
        return UnitWasDefeatedThisPhase(otherPlayer);
      case "IC27_103"://Grand Inquisitor — while damaged
        return unit.IsDamaged();
      case "ASH_030"://Marrok — while upgraded, loses Sentinel and gains Saboteur instead.
        return upgrades.length > 0;
      case "LOF_105"://Oppo Rancisis
        if(isRecursion) return false; //Prevent recursion
        for(const u of units) {
          if(u.playId === playId) continue;
          if(HasSaboteur(u.cardId, u.playId, player, true)) return true;
        }
        break;
    }
  }

  switch(cardId)
  {
    case "SEC_208"://Hunter
    case "LAW_231"://Weequay Pirate
    //Spark of Rebellion
    case "TS26_28"://Prime Minister Almec
    case "LAW_193"://Mid Rim Sharpshooter
    case "HMW_222"://Sandcrawler Sales Team
    case "SOR_194"://Rogue Operative
    case "SOR_205"://Jawa Scavenger
    case "SOR_239"://Rebel Pathfinder
    case "SOR_160"://Wolffe
    case "SOR_158"://Jedha Agitator
    case "SOR_143"://Fighters for Freedom
    case "SOR_133"://Seventh Sister
    case "SOR_197"://Lando Calrissian - Responsible Businessman
    case "SOR_013"://Cassian Andor - Dedicated to the Rebellion
    case "SHD_190"://Zuckuss
    case "SHD_147"://Ketsu Onyo
    case "SHD_162"://House Kast Soldier
    case "SHD_016"://Fennec Shand
    case "SHD_151"://Valiant Assault Ship
    case "SHD_134"://Guavian Antagonizer
    case "SHD_218"://Resourceful Pursuers
    case "SHD_165"://Unlicensed Headhunter
    case "TWI_148"://Senatorial Corvette
    case "TWI_228"://Droid Starfighter
    case "TWI_161"://Bold Recon Commando
    case "TWI_182"://Infiltrating Demolisher
    case "TWI_165"://Kit Fisto
    case "TWI_198"://Enfys Nest - Champion of Justice
    case "TWI_216"://Fives
    case "JTL_015"://Rio Durant - Wisecracking Wheelman
    case "IC27_132": // reprint of JTL_168
    case "JTL_168"://Insurgent Saboteurs
    case "JTL_166"://Orbiting K-Wing
    case "LOF_011"://Kit Fisto - Focused Jedi Master
    case "LOF_147"://Kit Fisto's Aethersprite
    case "LOF_166"://Blockade Runner
    case "LOF_199"://Depa Billaba
    case "SEC_199"://Bravo Squadron Fighter
    case "LAW_046"://Chirrut Îmwe (I Don't Need Luck)
    case "LAW_064"://Zuckuss (Dangerous)
    case "LAW_049"://Bith Brute
    case "LAW_070"://Devaronian Doorbuster
    case "LAW_196"://Relentless Hunters
    case "LAW_218"://Artful Pickpocket
    case "LAW_222"://Rebel Blockade Runner
    case "LAW_230"://Ohnaka Gang Starhopper
    case "LAW_234"://Kage Elite
    case "LAW_250"://Callous Bounty Hunter
    case "ASH_013"://Ezra Bridger (It's Now or Never) — deployed leader unit
    case "ASH_034"://Wicket - Yub Nub!
    case "ASH_141"://TIE Striker
    case "ASH_158"://Han Solo
    case "ASH_172"://Razor Crest
    case "ASH_173"://Shydopp Pirate Skiff
    case "ASH_192"://Fennec Shand
    case "ASH_193"://Emperor's Champion
    case "ASH_222"://Unsanctioned Patrol
    case "ASH_256"://Rebel Infiltrators
    case "IC27_119"://Sabine Wren - Liberator of Krownest
    case "HMW_234"://Ritual Dragon
    case "HMW_043"://Darth Vader - Any Methods Necessary
    case "HMW_017"://Osha (Haunted By Her Past) Leader Unit
    case "HMW_157"://Corpo Thugs
    case "HMW_198"://Treacherous Pyke
    case "HMW_245"://Trandoshan Collaborator
    case "SEC_160"://Reckless Rebel
    case "SEC_250"://Rebel Pathfinder
    case "TS26_74"://Pre Vizsla - For Mandalore!
    case "IC27_098"://Commander Pyre - Golden Menace
    case "IC27_123"://Jyn Erso - Her Father's Revenge
    case "IC27_128": // reprint of SEC_160
    case "IC27_152": // reprint of SEC_199
    case "IC27_007"://Asajj Ventress (Bald and Beautiful) Leader Unit
    case "LAW_017"://Han Solo (I Got a Really Good Feeling) Leader Unit
    case "SEC_018"://DJ (Need a Lift?) Leader Unit
    case "SEC_174"://Saw Gerrera's U-Wing
    case "ASH_255"://Anakin Skywalker - You Were Right About Me
    case "IC27_155"://Han Solo - Gamblin' Man
      return true;
    default: break;
  }
  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
        && playId !== theGhostPlayId
        && HasSaboteur("JTL_053", theGhostPlayId, player))
      return true;
  }

  return false;
}