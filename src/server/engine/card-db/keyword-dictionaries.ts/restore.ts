import { UpgradeBlanked } from "@/server/engine/named-cards";
import { FigureOfUnityGrants, KeywordsRemoved } from "@/server/engine/core-functions";
import { GetCurrentEffectsForPlayer, GetPlayIdForUniqueUnitInPlay, GetUnitInPlay, GetUnitsForPlayer, InitiativePlayer, IsCoordinateActive, LeaderAbilitiesIgnored, PlayerHasUnitWithTraitInPlay, TraitContains, GetGame, GetPlayer } from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";
import { CardAspects, CardTitle } from "@/server/engine/card-db/generated";
import { SupportGrantedCardId } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { Unit } from "@/server/engine/unit";

export function RestoreAmount(cardId: string, playId?: string, player?: PlayerId, isRecursion = false): number
{
  if (KeywordsRemoved(playId)) return 0; // SEC_185
  let amount = 0;

  if (player && playId) {
    //Support: the attacker has gained the supporting unit's keywords for this attack.
    const supported = SupportGrantedCardId(playId, player);
    if (supported) amount += RestoreAmount(supported);
    amount += FigureOfUnityGrants(playId, player); // SEC_104: Restore 1 per ready host
    //restore from effects
    for (const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if (currentEffect.cardId === "JTL_047_Restore_1" && TraitContains(cardId, "Vehicle", player)) {
        amount += 1;//Admiral Yularen - Fleet Coordinator
      }
      if (currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) {
        continue;
      }

      switch(currentEffect.cardId) {
        case "TS26_16_restore"://King Katuunko — all units, this phase
          amount += 1;
          break;
        case "SEC_045_restore"://Senator Chuchi On Attack
        case "ASH_004_restore"://Grand Admiral Thrawn leader Action
        case "IC27_004_restore"://Mace Windu (Here With Backup) leader Action
          amount += 2;
          break;
        case "TWI_129"://In Defense of Kamino
          amount += 2;
          break;
        case "JTL_097"://Leia Organa - Pilots, To Your Stations
          amount += 1;
          break;
        case "LOF_045"://Yaddle - A Chance To Make Things Right
          amount += 1;
          break;
        default: break;
      }
    }
    //passive effects from other units in play
    const units = GetUnitsForPlayer(player);
    for(const u of units)
    {
      if (Unit.FromInterface(u).LostAbilities()) continue;
      switch(u.cardId) {
        // "Each other friendly unit gains Restore 1." — an aura, so it stops while the source has
        // lost its abilities.
        case "IC27_013": //Nute Gunray (Ring Ring, Space Calling) — "Each other friendly SEPARATIST unit"
          if (u.playId !== playId && TraitContains(cardId, "Separatist", player, playId) && !Unit.FromInterface(u).LostAbilities()) amount += 1;
          break;
        case "TS26_40": // Obi-Wan Kenobi — other friendly Republic units
          if (u.playId !== playId && TraitContains(cardId, "Republic", player, playId) && !Unit.FromInterface(u).LostAbilities()) amount += 1;
          break;
        case "SOR_102": //Home One
        case "HMW_039": //Mother Talzin (Pledged to the Sisterhood)
        case "SEC_047": //Coronet - Stately Vessel
          if(u.playId !== playId && !Unit.FromInterface(u).LostAbilities()) amount += 1;
          break;
        default: break;
      }
    }

    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in RestoreAmount");
    const upgrades = unit.upgrades;
    for(const u of upgrades) {
      if (UpgradeBlanked(GetGame()?.currentGameState, u, unit)) continue;
      const upgradeCardID = u.cardId;
      switch(upgradeCardID) {
        case "TS26_37": amount += 1; break; // Abandoned the Order
        case "SOR_070": //Devotion
        case "HMW_096": //Devotion (HMW reprint)
          amount += 2;
          break;
        case "TWI_051"://For The Republic
          amount += IsCoordinateActive(player) ? 2 : 0;
          break;
        case "JTL_045"://Hera Syndulla Pilot
          amount += 1;
          break;
        case "LOF_053"://Heriloom Lightsaber
          amount += TraitContains(cardId, "Force", player) ? 1 : 0;
          break;
        case "ASH_114"://Sabine's Lightsaber - Not Alone. Two independent triggers: the host's
                       //TITLE, or the Force trait. Matching on title (not card id) is deliberate —
                       //every printing of Sabine Wren qualifies.
          amount += (CardTitle(cardId) === "Sabine Wren" || TraitContains(cardId, "Force", player)) ? 2 : 0;
          break;
        case "LOF_261"://Constructed Lightsaber
          amount += CardAspects(cardId)?.includes("Heroism") ? 2 : 0;
          break;
      }
    }

    //conditional restore
    switch(cardId) {
      case "ASH_122": // reprint of SOR_112
      case "SOR_112": amount += InitiativePlayer() === player ? 2 : 0; break;//Consortium Starviper
      case "TWI_062": amount += unit?.IsDamaged() ? 0 : 2; break;//Daughter of Dathomir
      case "LOF_105"://Oppo Rancisis
        if(isRecursion) return 0; //Prevent recursion
        for(const u of units) {
          if(u.playId === unit?.playId) continue;
          if(RestoreAmount(u.cardId, u.playId, player, true) > 0) {
            amount += 2;
            break;
          }
        }
        break;
      case "SEC_116": amount += PlayerHasUnitWithTraitInPlay(player, "Official") ? 2 : 0; break;//Nubian Star Skiff
      case "IC27_037": amount += unit.upgrades.length > 0 ? 2 : 0; break;//Finn (Stand and Fight) — while upgraded
      default: break;
    }
  }

  switch (cardId) {
    case "SOR_001": amount += !LeaderAbilitiesIgnored() ? 2 : 0; break;//Director Krennic - Aspiring To Authority
    case "LAW_009": amount += !LeaderAbilitiesIgnored() ? 1 : 0; break;//Hera Syndulla - Not Fighting Alone (Leader Unit)
    case "TS26_01": amount += !LeaderAbilitiesIgnored() ? 2 : 0; break;//Count Dooku - Offering Aid (Leader Unit)
    case "ASH_051": amount += 1; break;//Reinforcing Light Cruiser
    case "HMW_083": amount += 1; break;//Batcher
    case "SEC_045": amount += 1; break;//Senator Chuchi
    case "LAW_109": amount += 2; break;//Tantive IV
    case "SEC_027": amount += 1; break;//The Chancellor's Shuttle
    case "SEC_248": amount += 1; break;//B2EMO
    case "TS26_18": amount += 1; break;//Jendirian Valley
    case "SOR_034": amount += 1; break;//Del Meeko
    case "IC27_063": amount += 1; break;//Kylo's TIE Silencer - Follow My Lead
    case "SOR_044": amount += 1; break;//Restored Arc 170
    case "SOR_045": amount += 2; break;//Yoda - Old Master
    case "SOR_051": amount += 3; break;//Luke Skywalker - Jedi Knight
    case "SOR_097": amount += 1; break;//Admiral Ackbar
    case "SOR_102": amount += 2; break;//Home One
    case "SOR_243": amount += 2; break;//Regional Sympathizers
    case "SHD_004": amount += 3; break;//Rey - More Than A Scavenger
    case "SHD_041": amount += 1; break;//Kuiil - I Have Spoken
    case "SHD_044": amount += 2; break;//Razor Crest
    case "IC27_047": // reprint of SHD_055
    case "SHD_055": amount += 2; break;//Moisture Farmer
    case "SHD_095": amount += 1; break;//Clone Deserter
    case "SHD_098": amount += 2; break;//Sundari Peacekeeper
    case "SHD_099": amount += 2; break;//Echo
    case "SHD_250": amount += 2; break;//Tarfful
    case "SHD_259": amount += 2; break;//Twin Pod Cloud Car
    case "HMW_145": amount += 1; break;//Origin Tree Shyyyo
    case "HMW_260": amount += 2; break;//Queen Amidala (Retaking Theed)
    case "TWI_004": amount += 2; break;//Yoda - Sensing Darkness
    case "TWI_008": amount += 1; break;//Padme Amidala - Seving The Republic
    case "TWI_035": amount += 1; break;//Morgan Elsbeth
    case "TWI_039": amount += 2; break;//Malevolence
    case "TWI_092": amount += 1; break;//Admiral Yularen
    case "IC27_192": // reprint of TWI_244
    case "TWI_244": amount += 2; break;//ETA-2 Light Interceptor
    case "TWI_247": amount += 3; break;//AT-TE Vanguard
    case "JTL_038": amount += 2; break;//Corvus
    case "JTL_045": amount += 1; break;//Hera Syndulla
    case "JTL_071": amount += 2; break;//CR90 Relief Runner
    case "JTL_097": amount += 1; break;//Leia Organa
    case "JTL_114": amount += 2; break;//Adept ARC-170
    case "LOF_017": amount += 1; break;//Darth Revan
    case "IC27_018": // reprint of LOF_032
    case "LOF_032": amount += 2; break;//Magistrate's Scout
    case "LOF_039": amount += 2; break;//Darth Sidious
    case "ASH_102": amount += 2; break;//Ravager - Final Imperial Command
    case "LOF_045": amount += 1; break;//Yaddle
    case "LOF_057": amount += 2; break;//Owen Lars
    case "LOF_088": amount += 1; break;//Eye of Sion
    case "LOF_107": amount += 1; break;//Village Tender
    case "LOF_110": amount += 1; break;//Hive Defense Wing
    case "LOF_113": amount += 2; break;//Jedi Temple Guards
    case "LOF_116": amount += 2; break;//Relic Scavenger
    case "LOF_121": amount += 4; break;//The Purrgil King
    case "LOF_247": amount += 1; break;//Gungan Warrior
    case "LOF_253": amount += 1; break;//Longbeam Cruiser
    case "IC27_082": // reprint of IBH_020
    case "IBH_020": amount += 2; break;//Luke Skywalker
    case "IBH_058": //Lambda Shuttle
    case "IBH_084":
    case "IBH_090": amount += 1; break;
    case "SEC_005": amount += 4; break;//Satine Kryze
    case "SEC_043": amount += 2; break;//Chandrilan Sponsor
    case "SEC_047": amount += 1; break;//Coronet - Stately Vessel
    case "SEC_094": amount += 1; break;//Mina Bonteri
    case "SEC_103": amount += 3; break;//Mon Mothma
    case "LAW_050": amount += 2; break;//Honnah
    case "LAW_070": amount += 1; break;//Devaronian Doorbuster
    case "LAW_089": amount += 1; break;//Kanan Jarrus (Spectre One)
    case "LAW_090": amount += 1; break;//Toydarian Technician
    case "LAW_120": amount += 2; break;//Vigilant Scouts
    case "LAW_153": amount += 1; break;//Follower of the Code
    case "ASH_076": amount += 2; break;//Remnant Official
    case "ASH_095": amount += 1; break;//Remnant Interceptor
    case "ASH_096": amount += 1; break;//Forest Patroller
    case "ASH_106": amount += 1; break;//Pathfinder Sergeant
    case "ASH_256": amount += 1; break;//Rebel Infiltrators
    case "ASH_112": amount += 1; break;//Luke Skywalker
    case "HMW_036": amount += 2; break;//Kelnacca - Solitary Master
    case "HMW_001": amount += 2; break;//Asajj Ventress - No Time For Regret (deployed side)
    case "HMW_073": amount += 1; break;//Peppi Bow - Shaak Herder
    case "HMW_088": amount += 1; break;//Numa - Still Fighting
    case "HMW_076": amount += 1; break; //Yanna - Sanctuary Elder
    case "HMW_106": amount += 1; break; //Secessionist Convert
    case "HMW_092": amount += 2; break; //Starlit Purrgil
    case "HMW_120": amount += 2; break; //Auzituck Avenger
    case "HMW_132": amount += 1; break; //Tibidee Mate
    case "HMW_269": amount += 2; break; //Friendly Eopie
    case "SEC_066": amount += 3; break; //Alderaanian Envoys
    case "ASH_042": amount += 2; break; //Jabba the Hutt
    case "ASH_063": amount += 1; break; //Bo-Katan's Gauntlet
    case "ASH_077": amount += 1; break; //Ryder Azadi
    case "HMW_041": amount += 2; break; //Keeper of Skara Nal
    case "HMW_084": amount += 1; break; //Gunga City Guard
    case "SEC_259": amount += 1; break; //ASP Laborer
    case "TS26_17": amount += 2; break; //Rush Clovis - Trapped by Authority
    case "TS26_21": amount += 2; break; //Gar Saxon - Sundari Pillager
    case "IC27_075": amount += 2; break; //Red Leader - Wait For My Signal
    case "IC27_026": amount += 3; break; //Darth Sidious - Move Against the Jedi
    case "IC27_041": amount += 3; break; //Captain Rex - Staunch Advocate
    case "IC27_004": amount += 2; break; //Mace Windu - Here With Backup (deployed side)
    case "IC27_043": amount += 3; break; //Raddus - Hope of the Resistance
    case "HMW_066": {//Carrion Spike — "For each upgrade on your base, ... gains Restore 1." Scales,
                     //so it is a count rather than a flat grant; 0 upgrades means no Restore at all.
      const gs066 = GetGame()?.currentGameState;
      if (gs066 && player !== undefined) {
        amount += (GetPlayer(gs066, player).base.upgrades ?? []).length;
      }
      break;
    }
    default: break;
  }

  //ASH_057 Lothal E-Wing — "While an enemy unit is upgraded, this unit gains Restore 2."
  //Conditional on the OPPONENT's board, so it cannot live in the flat cardId switch above.
  if (player && cardId === "ASH_057") {
    const enemy = player === 1 ? 2 : 1;
    if (GetUnitsForPlayer(enemy).some(u => (u.upgrades?.length ?? 0) > 0)) amount += 2;
  }

  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
      && playId !== theGhostPlayId
      && RestoreAmount("JTL_053", theGhostPlayId, player) > 0)

    amount += RestoreAmount("JTL_053", theGhostPlayId, player);
  }

  if(amount > 0 && playId && GetUnitInPlay(playId, player)?.LostAbilities()) return 0;

  return amount;
}