import { UpgradeBlanked } from "@/server/engine/named-cards";
import { PlayerId } from "@/lib/engine/core-models";
import { UnitTitle, GetCurrentEffectsForPlayer, GetGame, GetPlayIdForUniqueUnitInPlay, GetResources, GetUnitInPlay, GetUnitsForPlayer, HasTheForce, InitiativePlayer, IsCoordinateActive, NumberOfUnitsInArena, PlayerControlsCardWithTrait, PlayerHasUnitInPlayWithMinimumPower, PlayerHasUnitWithAspectInPlay, PlayerHasUnitWithTraitInPlay, TraitContains , ImperialUnitInDiscardHasKeyword, GetBaseDamage, KeywordsRemoved } from "@/server/engine/core-functions";
import { CardAspects } from "@/server/engine/card-db/generated";
import { Unit } from "@/server/engine/unit";

/** True while any player controls an ASH_040 Poe Dameron whose abilities are active. */
function AllUnitsLoseSentinel(): boolean {
  const players: PlayerId[] = [1, 2];
  return players.some(p =>
    GetUnitsForPlayer(p).some(u => {
      if (u.cardId !== "ASH_040") return false;
      const poe = GetUnitInPlay(u.playId, p);
      return !!poe && !poe.LostAbilities();
    }),
  );
}

export function HasSentinel(cardId: string, playId?: string, player?: PlayerId, isRecursion = false): boolean
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  // ASH_040 Poe Dameron — "All units lose Sentinel." A constant ability that applies to EVERY
  // unit on both sides, so it is checked before any grant below (including self-Sentinel, which
  // ignores effects entirely). Not modelled as a currentEffect: those are only read for the
  // unit's own controller, and this must reach across the table.
  if (AllUnitsLoseSentinel()) return false;

  if (player && playId) {
    const otherPlayer = player == 1 ? 2 : 1;
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasSentinel");
    if (unit.LostAbilities()) return false;

    let hasSentinel = false;
    //Effect Sentinel
    if (GetCurrentEffectsForPlayer(player).some(e => e.cardId === "SEC_231" && e.targetPlayId === playId)) return true;
    for(const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if(currentEffect.cardId ==  "JTL_047_Sentinel" && TraitContains(cardId, "Vehicle", player)) return true;//Admiral Yularen - Fleet Coordinator
      if (currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) {
        continue;
      }

      switch(currentEffect.cardId) {
        case "ASH_127": hasSentinel = true; break;//The Twins — granted for the phase
        case "IC27_024": hasSentinel = true; break;//Grand Admiral Thrawn — granted with his Experience token
        case "IC27_046": hasSentinel = true; break;//Vigilant Defense — granted for the phase
        case "ASH_007_sentinel": hasSentinel = true; break;//Grand Admiral Sloane leader Action
        case "ASH_003_sentinel": hasSentinel = true; break;//Baylan Skoll (deployed) On Attack
        case "SEC_048": hasSentinel = true; break;//Captain Rex — this unit AND an enemy unit, for the phase
        case "LOF_096": hasSentinel = true; break;//Obi-Wan Kenobi — played a Force unit this phase
        case "SEC_041": hasSentinel = true; break;//Populist Advisor — after combat damage to your base
        case "SEC_248": hasSentinel = true; break;//B2EMO — chosen unit
        case "TS26_14": hasSentinel = true; break;//Yoda — the Clone Trooper he creates
        case "SEC_120": hasSentinel = true; break;//Naboo Security Force — chosen unit
        case "SOR_086": //Gladiator Star Destroyer
        case "HMW_246": hasSentinel = true; break;//Pyke Sarisa (same When Played)
        case "SEC_255": hasSentinel = true; break;//Remote Escort Tank — given for the phase
        case "LAW_104": hasSentinel = true; break;//Bodhi Rook — given for the phase
        case "ASH_091": hasSentinel = true; break;//Buy Time — the Mandalorian it creates
        case "SOR_003": hasSentinel = true; break;//Chewbacca (Walking Carpet)
        case "SHD_103": hasSentinel = true; break;//General Rieekan
        case "TWI_074": hasSentinel = true; break;//Guarding The Way
        case "SOR_140": return false;//SpecForce Soldier
        case "TWI_015": hasSentinel = true; break;//General Grievous Leader / Leader unit
        case "JTL_077": hasSentinel = true; break;//In The Heat of Battle
        case "TWI_033": if (cardId == "TWI_033") {hasSentinel = true;} break;//Calculating MagnaGuard
        case "TWI_046": hasSentinel = true; break;//Captain Typho
        case "TWI_250"://Sword and Shield Maneuver
          if(TraitContains(cardId, "Jedi", player)) hasSentinel = true;
          break;
        case "HMW_221": hasSentinel = true; break;//Teeka — given for the phase
        case "HMW_221_lose": return false;//Teeka — loses Sentinel for the phase
        case "JTL_229": hasSentinel = true; break;//Diversion
        case "SEC_031": hasSentinel = true; break;//Nute Gunray — another friendly Official, for the phase
        case "JTL_130": hasSentinel = true; break;//Timely Reinforcements
        //Legends of the Force
        case "LOF_008": hasSentinel = true; break;//Obi-Wan Kenobi (Protective Padawan)
        case "LOF_003": hasSentinel = true; break;//Ahsoka Tano Leader / Leader unit
        case "IC27_177": // reprint of LOF_223
        case "LOF_223": hasSentinel = true; break;//Force Illusion
        //Secrets of Power
        case "SEC_082": hasSentinel = true; break;//Chancellor Palpatine unit (SEC)
        case "ASH_099": hasSentinel = true; break;//Gozanti Assault Carrier On Attack (this phase)
        case "HMW_210": hasSentinel = true; break;//Sol On Attack (this phase)
        default: break;
      }
    }
    if(hasSentinel) return true;
    //Upgrades Sentinel
    const upgrades = unit.upgrades;
    for(const u of upgrades)
    {
      if (UpgradeBlanked(GetGame()?.currentGameState, u, unit)) continue;
      switch(u.cardId) {
        case "SOR_057"://Protector
        case "TWI_071"://Unshakeable Will
        case "JTL_058"://Academy Graduate
        case "JTL_003"://Lando Calrissian leader unit
        case "ASH_198"://Nowhere to Hide
          hasSentinel = true;
          break;
        //conditional upgrade sentinel
        case "JTL_109"://Jarek Yeager
          //Must OR: an unmet condition here can't erase Sentinel granted by another upgrade.
          hasSentinel ||= NumberOfUnitsInArena(player, "Ground") > 0
            && NumberOfUnitsInArena(player, "Space") > 0;
            break;
        case "TS26_22"://The Darksaber (Only the Strongest Shall Rule)
          hasSentinel = true;
          break;
        case "ASH_066"://Luke's Jedi Lightsaber — only on Luke Skywalker
          hasSentinel ||= UnitTitle(unit) === "Luke Skywalker";
          break;
        case "SEC_071"://Disciples' Devotion
        case "IC27_053"://Disciples' Devotion (reprint) — while attached unit is exhausted, it gains Sentinel.
          hasSentinel ||= !unit.ready;
          break;
        case "LOF_261"://Constructed Lightsaber
          if(!CardAspects(cardId)?.includes("Villainy") && !(CardAspects(cardId)?.includes("Heroism"))) hasSentinel = true;
          break;
        default: break;
      }
    }
    if(hasSentinel) return true;
    const units = GetUnitsForPlayer(player);
    switch(cardId) {
      //conditional sentinel
      //Spark of Rebellion
      case "LAW_105"://Sentinel while this unit is upgraded (a token counts)
        return unit.upgrades.length > 0;
      case "TS26_50": // General Grievous — "While this unit is undamaged, he gains Sentinel."
        return unit.damage === 0;
      case "TS26_20": // 501st Veteran — while undamaged
        return unit.damage === 0;
      case "SOR_211"://Gamorrean Guards
        return PlayerHasUnitWithAspectInPlay(player, "Cunning", true, playId);
      case "HMW_259"://Pack Guardian — while ready
        return unit.ready;
      case "HMW_142": {//Wookiee Rangers — "another Wookiee unit OR a Kashyyyk base". Both halves
                       //are independent; a board with a second Wookiee hides a missing base check.
        const pState142 = player === 1
          ? GetGame()!.currentGameState.player1
          : GetGame()!.currentGameState.player2;
        return PlayerHasUnitWithTraitInPlay(player, "Wookiee", true, playId)
          || TraitContains(pState142.base.cardId, "Kashyyyk", player);
      }
      case "HMW_137"://V-19 Skirmisher — "While you control 3 or more units" (itself included, either arena)
        return units.length >= 3;
      case "HMW_074"://Yord Fandar — "While A BASE has 15 or more damage on it". Either base: the
                     //text is unqualified, so the opponent's battered base switches him on too.
        return GetBaseDamage(1) >= 15 || GetBaseDamage(2) >= 15;
      case "IC27_090"://Homestead Militia (reprint of SOR_113)
      case "SOR_113"://Homestead Militia (SOR)
      case "JTL_113"://Homestead Militia (JTL)
        return GetResources(player).length >= 6;
      case "SOR_048"://Vigilant Honor Guards
      case "SEC_063"://Rotunda Senate Guards (same text)
      case "IC27_050"://Rotunda Senate Guards (reprint)
        return !unit.IsDamaged();
      case "SOR_065"://Baze Melbus
        return InitiativePlayer() === player;
      case "SOR_082"://Emperor's Royal Guard
      //Shadows of the Galaxy
        return PlayerHasUnitWithTraitInPlay(player, "Official");
      case "SHD_247"://Protector of the Throne
        return upgrades.length > 0;
      case "ASH_030"://Marrok — Sentinel; while upgraded, loses Sentinel and gains Saboteur instead.
        return upgrades.length === 0;
      case "SHD_112"://Gamorrean Retainer
          return PlayerHasUnitWithAspectInPlay(player, "Command", true, playId);
      case "ASH_243"://Darth Vader (Meet Your Destiny) — "While this unit is ready, he gains Sentinel."
        return unit.ready;
      case "ASH_120"://Warrior of Clan Kryze — while you control another exhausted unit
        return units.some(u => u.playId !== playId && !u.ready);
      case "ASH_078"://B-Wing Rearguard — while you control a ground unit
        return NumberOfUnitsInArena(player, "Ground") > 0;
      case "ASH_008"://Moff Gideon (deployed) — gains this keyword if an Imperial unit in
                     //your discard pile has it. Printed keywords only.
        return ImperialUnitInDiscardHasKeyword(player, c => HasSentinel(c));
      case "ASH_049": {//Shin Hati (Going Somewhere?) — while she is the only friendly NON-LEADER
                       //ground unit. A friendly space unit, or a deployed leader standing beside
                       //her on the ground, both leave the condition intact.
        const gs049 = GetGame()?.currentGameState;
        if (!gs049) return false;
        const ground049 = (player === 1 ? gs049.player1 : gs049.player2).groundArena;
        const nonLeaders049 = ground049.filter(u => !Unit.FromInterface(u).IsLeader());
        return nonLeaders049.length === 1 && nonLeaders049[0].playId === playId;
      }
      default: break;
    }
    // ASH_007 Grand Admiral Sloane (deployed) — "Each OTHER friendly unit gains Overwhelm and
    // Sentinel." A board-wide grant from a unit rather than from an effect, so it is checked for
    // every unit rather than being listed per card.
    if (GetUnitsForPlayer(player).some(
      u => u.cardId === "ASH_007" && u.playId !== playId && !Unit.FromInterface(u).LostAbilities(),
    )) return true;
    switch (cardId) {
      case "ASH_079"://Koska Reeves — while you control a token unit (any token, not just hers)
        return GetUnitsForPlayer(player).some(u => Unit.FromInterface(u).IsTokenUnit());
      case "SHD_034"://Supercommando Squad
        return upgrades.length > 0;
      case "SHD_052"://Sugi
        return GetUnitsForPlayer(otherPlayer).some(u => u.upgrades?.length > 0);
      //Twilight of the Republic
      case "TWI_043"://Outspoken Representative
        return PlayerHasUnitWithTraitInPlay(player, "Republic", true, playId);
      case "TWI_061"://Infantry of the 212th
        return IsCoordinateActive(player);
      case "TWI_054"://Duchess's Champion
        return IsCoordinateActive(otherPlayer);
      //Jump to Lightspeed
      case "JTL_104"://Raddus
        return PlayerControlsCardWithTrait(player, "Resistance", true, playId);
      case "JTL_107"://Bunker Defender
        return PlayerHasUnitWithTraitInPlay(player, "Vehicle");
      case "JTL_053"://The Ghost
        return upgrades.length > 0;
      //Legends of the Force
      case "LOF_196"://Jedi Sentinel
        return HasTheForce(player);
      case "LOF_085"://Praetorian Guard
        return PlayerHasUnitInPlayWithMinimumPower(player, 4);
      case "LOF_105": //Oppo Rancisis
        if(isRecursion) return false; //Prevent recursion
        for(const u of units) {
          if(u.playId == playId) continue;
          if(HasSentinel(u.cardId, u.playId, player, true)) return true;
        }
        break;
      //Secrets of Power
      case "SEC_079"://Corrupt Politician
        return GetUnitsForPlayer(player).length > GetUnitsForPlayer(otherPlayer).length;
      default: break;
    }
  }

  //Self Sentinel
  switch(cardId) {
    case "TS26_30": // Maul
    case "TS26_24": // Sundari Gauntlet
    case "SEC_090"://Director Krennic - I Lose Nothing But Time
    case "HMW_251"://Blockade Ship
    case "IC27_143"://Wat Tambor - Warped Warbling
    case "IC27_037"://Finn - Stand and Fight
    case "IC27_080": // reprint of IBH_014
    case "IC27_181": // reprint of JTL_241
    case "IC27_075"://Red Leader - Wait For My Signal
    case "IC27_079"://Qui-Gon Jinn - Unwavering Belief
    case "IC27_032"://Kaydel Connix - Keep Going!
    case "IC27_041"://Captain Rex - Staunch Advocate
    case "IC27_065"://Darth Maul - Mindful Apprentice
    case "IC27_083"://Padmé Amidala - With Great Pleasure
    case "IC27_084"://Negotiator - Prepare the Troops
    case "IC27_162"://Chewbacca - Cool Backpack
    case "IC27_170": // reprint of TWI_207
    case "ASH_028"://Paz Vizsla - For a Brighter Future
    case "SOR_003"://Chewbacca - Walking Carpet
    case "SOR_035"://Lieutenant Childsen
    case "SOR_037"://Academy Defense Walker
    case "SOR_049"://Obi-Wan Kenobi
    case "SOR_052"://Redemption
    case "SOR_056"://Bendu
    case "SOR_063"://Cloud City Wing Guard
    case "SOR_066"://System Patrol Craft
    case "SOR_090"://Devastator
    case "SOR_098"://Echo Base Defender
    case "SOR_099"://Bright Hope
    case "SOR_196"://Chewbacca
    case "SOR_229"://Cell Block Guard
    case "SOR_250"://Corellian Freighter
    case "SHD_029"://Pyke Sentinel
    case "SHD_035"://Clan Saxon Gauntlet
    case "SHD_065"://Vigilant Pursuit Craft
    case "IC27_036"://Concord Dawn Interceptors (reprint of SHD_042)
    case "SHD_042"://Concord Dawn Interceptors
    case "SHD_043"://Village Protectors
    case "SHD_049"://The Mandalorian unit
    case "SHD_062"://Niima Outpost Constables
    case "SHD_084"://Phase-III Dark Trooper
    case "SHD_089"://Pirate Battle Tank
    case "SHD_237"://Black Sun Starfighter
    case "SHD_063"://System Patrol Craft
    case "SHD_238"://Cell Block Guard
    case "TWI_003"://Obi-wan Kenobi
    case "TWI_037"://Droideka Security
    case "TWI_065"://Falchion Ion Tank
    case "TWI_098"://Republic Defense Carrier
    case "TWI_113"://B2 Legionnaires
    case "TWI_118"://Gor
    case "TWI_207"://B1 Security Team
    case "TWI_232"://Patrolling AAT
    case "TWI_245"://Armored Saber Tank
    case "JTL_003"://Lando Calrissian leader unit
    case "JTL_040"://Fleet Interdictor
    case "JTL_058"://Academy Graduate
    case "JTL_064"://Omicron Strike Craft
    case "JTL_068"://Perimeter AT-RT
    case "JTL_072"://Wing Guard Security Team
    case "JTL_110"://Scouting Headhunter
    case "JTL_184"://Contracted Jumpmaster
    case "JTL_224"://Shadowed Hover Tank
    case "JTL_241"://Rogue-Class Starfighter
    case "JTL_252"://Tantive IV
    case "LOF_001"://Kylo Ren - We're Not Done Yet
    case "LOF_034"://Supremacy TIE/sf
    case "LOF_044"://Loth-Wolf
    case "LOF_067"://Chirrut Imwe
    case "LOF_069"://Graceful Purrgil
    case "IBH_003"://Chewbacca
    case "IBH_046"://Chewbacca (alt printing)
    case "IBH_014"://Bright Hope
    case "IBH_026"://Bright Hope (alt printing)
    case "IBH_070"://Blizzard Force AT-ST
    case "IBH_089"://Blizzard Force AT-ST (alt printing)
    case "IBH_103"://Blizzard Force AT-ST (alt printing)
    case "IBH_079"://Death Squadron Star Destroyer
    case "IBH_098"://Death Squadron Star Destroyer (alt printing)
    case "SEC_036"://Dogmatic Shock Squad
    case "SEC_049"://Jade Squadron Patrol
    case "SEC_057"://Lobot
    case "SEC_098"://Captain Typho
    case "SEC_262"://Ando Commission
    case "LAW_036"://Obi-Wan Kenobi (Protector of Felucia)
    case "LAW_047"://Baze Malbus (Good Luck)
    case "LAW_121"://Canto Bight Security
    case "LAW_224"://Liberty (Draw Their Fire!)
    case "LAW_092"://Two-Faced Troig
    case "LAW_254"://Stalwart Fleet Trooper
    case "LAW_045"://Zeb Orellios
    case "LAW_049"://Bith Brute
    case "LAW_060"://Quarren Contractor
    case "LAW_100"://IGV-55 Listener
    case "LAW_114"://Alkenzi Patroller
    case "LAW_118"://Droid Laser Turret
    case "LAW_251"://Night Wind Assailants
    case "LAW_263"://Kessel Hulk
    case "LAW_108"://Lando Calrissian - Eyes Open
    case "ASH_065"://Home One - Heart of the Fleet
    case "ASH_073"://Palace Chef Droid
    case "ASH_029"://Scorpenek Annihilator Droid
    case "ASH_048"://Imperial Armored Commando
    case "ASH_117"://Outland Protector
    case "ASH_126"://Survivors' Langskib
    case "ASH_097"://Moff Gideon (Remnant Commander)
    case "ASH_239"://Imperial Loyalist
    case "ASH_252"://N5 Sentry Droid
    case "ASH_083"://Summa-verminoth
    case "ASH_109"://T-6 Shuttle 1974
    case "SEC_117"://Consular's Cruiser
    case "HMW_107"://Stormtrooper Patrol
    case "HMW_048"://Vernestra Rwoh - We Should Handle This Ourselves
    case "HMW_010"://Tarfful (deployed leader unit) — printed Sentinel
    case "TS26_02"://Anakin Skywalker (Protect Her At All Costs) — deployed leader unit, printed Sentinel
    case "SEC_086"://Cruel Commandos
    case "HMW_069"://Imperial Venator
    case "HMW_075"://Wookiee Protector
    case "HMW_089"://Territorial Mudhorn
    case "HMW_226"://Gungan Battle Wagon
    case "JTL_258"://Corellian Freighter
    case "SEC_060"://Defense Fleet X-Wing
    case "ASH_219"://Jod Na Nawood
    case "LAW_237"://Qui-Gon Jinn
    case "TS26_26"://Mother Talzin
    case "TS26_34"://Fives
    case "TS26_44"://Arena Reek - Lumbering Beast
      return true;
  }

  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
      && playId !== theGhostPlayId
      && HasSentinel("JTL_053", theGhostPlayId, player))

    return true;
  }

  return false;
}