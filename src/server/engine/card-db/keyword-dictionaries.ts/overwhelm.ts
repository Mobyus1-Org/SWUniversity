import { LiveBaseUpgrades } from "@/server/engine/named-cards";
import { UpgradeBlanked } from "@/server/engine/named-cards";
import { GetGame } from "@/server/engine/core-functions";
import { FigureOfUnityGrants, KeywordsRemoved } from "@/server/engine/core-functions";
import { GetGameState, GetPlayer, GetCurrentEffectsForPlayer, GetLeaderForPlayer, GetPlayIdForUniqueUnitInPlay, GetResources, GetUnitInPlay, GetUnitsForPlayer, HasTheForce, IsCoordinateActive, LeaderAbilitiesIgnored, PlayerHasUnitWithTraitInPlay, TraitContains , ImperialUnitInDiscardHasKeyword } from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";
import { CardCost } from "@/server/engine/card-db/generated";
import { SupportGrantedCardId } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { Unit } from "@/server/engine/unit";

/**
 * @param defenderPlayId - playId of the defending unit. When provided,
 *   indicates we are attacking a unit (used to derive `attackingUnit` and for
 *   conditional-overwhelm checks on SOR_130 / SHD_138).
 * @param defenderPlayer - the controller of the defending unit.
 */
export function HasOverwhelm(cardId: string,
  playId?: string,
  player?: PlayerId,
  defenderPlayId?: string,
  defenderPlayer?: PlayerId,
  isRecursion = false
): boolean | undefined
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  // Overwhelm is only relevant when attacking a unit – infer from whether a
  // defender was supplied.  Callers that provide no defenderPlayId are doing
  // a static keyword check and we conservatively treat it as NOT attacking.
  const attackingUnit = defenderPlayId != null;
  if (player && playId) {
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasOverwhelm");
    if(unit.LostAbilities()) return false;
    // ASH_150 Deadly Vulnerability: while the defending unit has this upgrade, the attacker loses
    // Overwhelm for this attack. Checked before any grant path so it always wins.
    if (defenderPlayId && defenderPlayer) {
      const defender150 = GetUnitInPlay(defenderPlayId, defenderPlayer);
      if (defender150 && defender150.upgrades.some(u => u.cardId === "ASH_150")) return false;
    }
    //Support: the attacker has gained the supporting unit's keywords for this attack.
    const supported = SupportGrantedCardId(playId, player);
    if (supported && HasOverwhelm(supported)) return true;
    if (FigureOfUnityGrants(playId, player) > 0) return true;
    // LAW_205 Flash the Vents / SEC_157 One Way Out — Overwhelm for this attack.
    if (GetCurrentEffectsForPlayer(player).some(e => (e.cardId === "LAW_205" || e.cardId === "SEC_157") && e.targetPlayId === playId)) return true;
    // SEC_139 Miraj Scintel — "While a friendly unit is attacking a damaged unit, the attacker gains Overwhelm."
    if (defenderPlayId && defenderPlayer && (GetUnitInPlay(defenderPlayId, defenderPlayer)?.damage ?? 0) > 0
        && GetUnitsForPlayer(player).some(u => u.cardId === "SEC_139" && !Unit.FromInterface(u).LostAbilities())) return true;
    const units = GetUnitsForPlayer(player);
    //other units passive abilities that give overwhelm
    for(const u of units)
    {
      if (Unit.FromInterface(u).LostAbilities()) continue;
      switch(u.cardId)
      {
        case "SHD_007"://Moff Gideon - Formidable Commander "Each friendly unit that costs 3 or less gets +1/+0 and gains Overwhelm while attacking an enemy unit."
          if (attackingUnit && CardCost(unit.cardId) <= 3) return true;
          break;
        case "TWI_009"://Maul Leader Unit
        case "TS26_05"://Savage Opress Leader Unit — same "each other friendly unit gains Overwhelm"
          if(u.playId !== playId && !LeaderAbilitiesIgnored()) return true;
          break;
        case "TWI_114"://Clone Commander Cody
          if(u.playId !== playId && IsCoordinateActive(player)) return true;
          break;
        case "IC27_101"://General Hux - Fire Ventral Cannons: "Each other friendly First Order unit gains Overwhelm."
          if (u.playId !== playId && !Unit.FromInterface(u).LostAbilities()
              && TraitContains(unit.cardId, "First Order", player, playId)) return true;
          break;
        case "JTL_161"://Captain Tarkin
          if(TraitContains(unit.cardId, "Vehicle", player)) return true;
          break;
        case "SEC_099"://Naboo Royal Starship
          if(unit.IsLeader()) return true;
          break;
        default: break;
      }
    }
    //Check current effects for overwhelm
    for (const currentEffect of GetCurrentEffectsForPlayer(player)) {
      if (currentEffect.targetPlayId && currentEffect.targetPlayId !== playId) continue;
      switch(currentEffect.cardId) {
        case "TWI_009"://Maul Leader
          return !LeaderAbilitiesIgnored();
        case "SHD_155"://Heroic Resolve
        case "TWI_178"://Planetary Invasion
        case "LOF_140"://Darth Maul's Lightsaber
        case "LOF_114"://Kaadu
        case "LOF_126"://Overpower
        case "ASH_007_overwhelm"://Grand Admiral Sloane leader Action — for this phase
        case "HMW_041"://Keeper of Skara Nal — Overwhelm for this attack
        case "LAW_001"://Saw Gerrera — Overwhelm for this attack
        case "IC27_077"://Mon Mothma — Overwhelm for this attack
        case "IC27_127"://Act of Aggression — Overwhelm for this phase
          return true;
        default: break;
      }
    }
    // TS26_05 Savage Opress, front — from the LEADER ZONE: "Each friendly unit with the most power
    // among friendly units gains Overwhelm." Every unit tied for the most has it. Deployed, the unit
    // side's "each other friendly unit" aura above takes over.
    const leaderSavage = GetLeaderForPlayer(player);
    if (leaderSavage.cardId === "TS26_05" && !leaderSavage.deployed && !LeaderAbilitiesIgnored()
        && unit.CurrentPower() >= Math.max(...units.map(u => Unit.FromInterface(u).CurrentPower()))) {
      return true;
    }
    // ASH_007 Grand Admiral Sloane (deployed) — "Each OTHER friendly unit gains Overwhelm and
    // Sentinel." Board-wide from a unit, so it is checked for everyone rather than listed per card.
    if (GetUnitsForPlayer(player).some(
      u => u.cardId === "ASH_007" && u.playId !== playId && !Unit.FromInterface(u).LostAbilities(),
    )) return true;

    // HMW_112 Military Academy — "Attached base gains: Friendly units gain Overwhelm."
    if (LiveBaseUpgrades(GetGameState(), player).some(u => u.cardId === "HMW_112")) return true;

    // Check upgrades
    const upgrades = unit.upgrades;
    for (const u of upgrades) {
      if (UpgradeBlanked(GetGame()?.currentGameState, u, unit)) continue;
      switch(u.cardId) {
        case "TWI_236"://Grievous's Wheel Bike
        case "TWI_119"://Nameless Valor
        case "ASH_181"://Mark My Words — attached unit gains Overwhelm
          return true;
        case "JTL_150"://Biggs Darklighter — "If ATTACHED UNIT is a Fighter, it gains Overwhelm."
                       // The trait belongs to the host, not to Biggs (a Rebel Pilot): reading
                       // u.cardId here made the grant dead code.
          if(TraitContains(cardId, "Fighter", player, playId)) return true;
          break;
      }
    }

    //conditional overwhelm
    switch(cardId) {
      case "ASH_008"://Moff Gideon (deployed) — gains this keyword if an Imperial unit in
                     //your discard pile has it. Printed keywords only.
        return ImperialUnitInDiscardHasKeyword(player, c => HasOverwhelm(c) === true);
      case "SOR_130"://First Legion Snowtrooper "While attacking a damaged unit, this unit gets +2/0 and gains Overwhelm."
        if (!defenderPlayId || !defenderPlayer) break;
        return GetUnitInPlay(defenderPlayId, defenderPlayer)?.IsDamaged();
      case "SHD_138"://Jango Fett - Renowned Bounty Hunter "While attacking a unit with a Bounty, this unit gets +3/+0 and gains Overwhelm."
        if (!defenderPlayId || !defenderPlayer) break;
        return GetUnitInPlay(defenderPlayId, defenderPlayer)?.HasBounty();
      case "IC27_086"://Enfys Nest (No More!) — "While attacking a unit that costs 3 or less, +2/+0 and gains Overwhelm."
        if (!defenderPlayId || !defenderPlayer) break;
        { const d086 = GetUnitInPlay(defenderPlayId, defenderPlayer);
          return !!d086 && (CardCost(d086.cardId) ?? 0) <= 3; }
      case "HMW_118"://Ryyk Blademaster — same condition as its Ambush half (see ambush.ts)
        return GetResources(player).length >= 6;
      case "HMW_117"://Chewbacca - Resourceful Wookiee — "While each resource you control is exhausted"
        return GetPlayer(GetGameState(), player).resources.every(r => !r.ready);
      case "SHD_169"://Clan Challengers
        return upgrades.length > 0;
      case "TWI_130"://Bo-Katan Kryze
        return PlayerHasUnitWithTraitInPlay(player, "Mandalorian", true, playId);
      case "JTL_137"://Vonreg's TIE Interceptor
        return unit.CurrentPower() >= 4;
      case "LOF_007"://Avar Kriss Leader unit
        return HasTheForce(player);
      case "LOF_105"://Oppo Rancisis
        if(isRecursion) return false; //Prevent recursion
        for(const u of units) {
          if(u.playId === playId) continue;
          if(HasOverwhelm(u.cardId, u.playId, player)) return true;
        }
        break;
      default: break;
    }
  }

  switch(cardId)
  {
    case "ASH_159": // Alphabet Squadron U-Wing
    case "SEC_089"://PreMor Personnel Carrier
    case "SEC_102"://Renowned Dignitaries
    //leader units
    case "LOF_229"://Kylo Ren - I Know Your Story
    case "HMW_051"://Third Sister - Cycle of Vengeance
    case "LAW_010"://Leia Organa (LAW) Leader Unit - Someone Who Loves You
    case "SHD_007"://Moff Gideon Leader Unit
    case "TWI_012"://Anakin Skywalker Leader Unit
    case "TWI_005"://Count Dooku Leader Unit
    case "TWI_009"://Maul Leader Unit
    case "TS26_05"://Savage Opress Leader Unit
      return !LeaderAbilitiesIgnored();
    //non-leader units
    case "LAW_034"://Chewbacca - Mighty Rescuer
    case "SOR_232"://AT-ST
    case "SOR_164"://Wampa
    case "SOR_117"://Mercenary Company
    case "SOR_135"://Emperor Palpatine (Master of the Dark Side)
    case "SOR_145"://K-2SO (Cassian's Counterpart)
    case "SOR_090"://Devastator (Inescapable)
    case "SOR_116"://Steadfast Battalion
    case "SHD_136"://Death Watch Loyalist
    case "SHD_154"://Wrecker
    case "SHD_118"://Kihraxz Heavy Fighter
    case "SHD_242"://Gideon's Light Cruiser
    case "SHD_172"://Krayt Dragon
    case "SHD_090"://Maul
    case "SHD_158"://Wild Rancor
    case "SHD_235"://Ruthless Assassin
    case "SHD_140"://Trandoshan Hunters
    case "SHD_009"://Hunter (Outcast Sergeant)
    case "JTL_140"://IG-2000
    case "JTL_154"://Profundity
    case "JTL_163"://AT-DP Occupier
    case "SHD_092"://Finalizer
    case "SHD_121"://Mercenary Company
    case "JTL_090"://Executor
    case "TWI_093"://Advanced Recon Commando
    case "TWI_159"://Dendup's Loyalist
    case "TWI_113"://B2 Legionnaires
    case "TWI_118"://Gor
    case "TWI_166"://Aurra Sing
    case "TWI_149"://Low Altitude Gunship
    case "TWI_138"://Count Dooku (Fallen Jedi)
    case "JTL_118"://MC30 Assault Frigate
    case "JTL_138"://Decimator of Dissidents
    case "TWI_114"://Clone Commander Cody
    case "LOF_137"://Savage Opress
    case "LOF_234"://Darth Malak
    case "LOF_131"://Strikeship
    case "LOF_001"://Kylo Ren LOF
    case "LOF_086"://Drengir Spawn
    case "LOF_149"://Mace Windu
    case "LOF_088"://Eye of Sion
    case "LOF_080"://Exegol Patroller
    case "LOF_109"://Mynock
    case "LOF_120"://Trident Assault Ship
    case "SEC_081"://Major Partagaz
    case "LAW_032"://Cad Bane (Now It's My Turn)
    case "LAW_054"://Maul (Master of the Shadow Collective)
    case "LAW_084"://Krrsantan (Hit and Run)
    case "LAW_038"://Lepi Lookout
    case "LAW_081"://Sullustan Sapper
    case "LAW_162"://Beach Patrol AT-ACT
    case "LAW_177"://Son-tuul Berserkers
    case "LAW_259"://Cartel Heavy Fighter
    case "ASH_029"://Scorpenek Annihilator Droid
    case "ASH_096"://Forest Patroller
    case "ASH_121"://Blurrg
    case "ASH_241"://Marrok's Fiend Fighter
    case "ASH_129"://Defenders of the Forest
    case "ASH_007"://Grand Admiral Sloane (deployed) — printed on his own unit side
    case "ASH_011"://Cad Bane (Still Faster than You) — deployed leader unit
    case "ASH_148"://Ninth Sister - Hulking Inquisitor
    case "ASH_143"://Tempest Lieutenant
    case "ASH_164"://Alamite Hunter
    case "HMW_121"://Hijacked AT-ST
    case "SEC_086"://Cruel Commandos
    case "HMW_248"://Defoliator Tank
    case "HMW_146"://Outer Rim Garrison
    case "HMW_042"://Dooku - Corruption Must Be Eradicated
    case "HMW_049"://Greater Sarlacc
    case "HMW_152"://Babwa Venomor - Burning Kashyyyk
    case "HMW_139"://Flock of Mynocks
    case "HMW_183"://Nightsister Prodigy
    case "LOF_164"://Wampa
    case "SEC_113"://Daro Commando
    case "SEC_173"://Republic War Walker
    case "ASH_039"://Baylan Skoll
    case "HMW_188"://Giant Gorax
    case "TS26_21"://Gar Saxon - Sundari Pillager
    case "IC27_058"://General Veers - Prepared
    case "IC27_059": // reprint of LOF_080
    case "IC27_065"://Darth Maul - Mindful Apprentice
    case "IC27_074": // reprint of TWI_093
    case "IC27_091": // reprint of ASH_129
    case "IC27_183": // reprint of SOR_232
    case "IC27_006"://Luke Skywalker - I Have to Face Him (deployed side)
    case "IC27_068"://Devastator - Lord Vader's Flagship
    case "IC27_109"://Supreme Leader Snoke - Darkness Rising
    case "IC27_101"://General Hux - Fire Ventral Cannons!
    case "IC27_122"://The Ghost - Whale Watching
      return true;
    default: break;
  }
  //JTL_053: The Ghost - Heart of the Family
  if (player) {
    const theGhostPlayId = GetPlayIdForUniqueUnitInPlay("JTL_053", player);
    if(theGhostPlayId !== "0" && TraitContains(cardId, "Spectre", player)
        && playId !== theGhostPlayId
        && HasOverwhelm("JTL_053", theGhostPlayId, player))
      return true;
  }

  return false;
}