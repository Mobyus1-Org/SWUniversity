import { NameBlanked } from "@/server/engine/named-cards";
import { CardKeywords } from "@/server/engine/card-db/keyword-dictionaries.ts/all-keywords";
import { CardInPlay, CONDEMN_BLANK, HP_MOD, PHASE_STAT_MOD, POWER_MOD, PlayerId, Unit as UnitInterface } from "@/lib/engine/core-models";
import { IsLeaderUnit, BD1GrantActive, PlayerControlsCardWithTitle, GetCurrentEffectsForPlayer, EffectiveRaid, GetHand, GetUnitsForPlayer, GetLeaderForPlayer, GetResources, GetBaseDamage, LeaderAbilitiesIgnored, TraitContains, CardIsLeader, IsCoordinateActive, InitiativePlayer, HasTheForce, DistinctCostsInDiscard, UnitArenaOf, GetGame, UnitHasNoAbilities, TokenUnitAttackedThisPhase, UpgradeEntriesYouControl, UNIT_HEALED } from "@/server/engine/core-functions";
import { CardArena, CardAspects, CardCost, CardHp, CardPower, CardTitle, CardType } from "@/server/engine/card-db/generated";
import { UpgradeHpOf, UpgradePowerOf } from "@/server/engine/card-db/upgrade-stats";
import { CountBounties } from "@/server/engine/card-db/keyword-dictionaries.ts/bounty";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";
import { HasGrit } from "./card-db/keyword-dictionaries.ts/grit";
import { HasSentinel } from "./card-db/keyword-dictionaries.ts/sentinel";

/**
 * Re-entrancy guard for ASH_206 Kelleran Beq, whose power depends on other units' current power.
 * With two Kellerans in play the lookup would otherwise recurse forever; while non-zero, a nested
 * Kelleran computes its power without the "+1 per 0-power unit" term.
 */
let kelleranPowerDepth = 0;

export class Unit implements UnitInterface {
  cardId: string;
  playId: string;
  controller: PlayerId;
  owner: PlayerId;
  ready: boolean;
  damage: number;
  upgrades: CardInPlay[];
  captives: Unit[];
  numUses: number;
  isClone: boolean;
  namedCardTitle?: string;

  constructor(cardId: string, playId: string, owner: PlayerId, isClone = false) {
    this.cardId = cardId;
    this.playId = playId;
    this.controller = owner;
    this.owner = owner;
    this.ready = false;
    this.damage = 0;
    this.upgrades = [];
    this.captives = [];
    this.numUses = 0;
    this.isClone = isClone;
  }

  static FromInterface(unit: UnitInterface): Unit {
    const newUnit = new Unit(unit.cardId, unit.playId, unit.owner, unit.isClone);
    newUnit.controller = unit.controller;
    newUnit.ready = unit.ready;
    newUnit.damage = unit.damage;
    newUnit.upgrades = unit.upgrades;
    newUnit.captives = unit.captives.map(c => Unit.FromInterface(c));
    newUnit.isClone = unit.isClone;
    newUnit.numUses = unit.numUses;
    newUnit.namedCardTitle = unit.namedCardTitle;
    return newUnit;
  }

  IsLeader(): boolean {
    return CardIsLeader(this.cardId) || this.HasPilotLeader();
  }

  HasPilotLeader(): boolean {
    const exceptions = ["JTL_013"]//Poe Dameron - I Can Fly Anything

    return this.upgrades.some(u => CardIsLeader(u.cardId) && !exceptions.includes(u.cardId));
  }

  // Keep in sync with the token unit IDs spawnToken() can create in token-helpers.ts — a token
  // missing from this list is treated as a real card, so it wrongly goes to a hand/discard and
  // can be held captive.
  IsTokenUnit(): boolean {
    return Unit.CardIsTokenUnit(this.cardId);
  }

  /** Whether `cardId` is a token unit — for ledgers that keep only the cardId (TS26_07 Asajj). */
  static CardIsTokenUnit(cardId: string): boolean {
    switch(cardId) {
      case "TWI_T01": //Battle Drod
      case "TWI_T02": //Clone Trooper
      case "JTL_T01": //TIE Fighter
      case "JTL_T02": //X-Wing
      case "SEC_T01": //Spy
      case "ASH_T01": //Mandalorian
      case "HMW_T03": //Beast
        return true;
      default: break;
    }

    return false;
  }

  IsDamaged(): boolean {
    return this.damage > 0;
  }

  /** SEC_038 Condemn's "while attacking, loses all other abilities" is in force on this unit. */
  HasCondemnBlank(): boolean {
    return GetCurrentEffectsForPlayer(this.controller)
      .some(e => e.cardId === CONDEMN_BLANK && e.targetPlayId === this.playId);
  }

  LostAbilities(ignoreFirstCardId: string = ""): boolean {
    // SEC_046 Galen Erso — named cards lose all abilities.
    if (NameBlanked(GetGame()?.currentGameState, this.cardId, this.owner)) return true;
    return this.LostAbilitiesByEffects(ignoreFirstCardId);
  }

  /** Ability loss from anything except being named. */
  LostAbilitiesByEffects(ignoreFirstCardId: string = ""): boolean {
    // An effect aimed at this unit stays on it when it changes sides; an untargeted one is per player.
    const currentEffects = (GetGame()?.currentGameState.currentEffects ?? [])
      .filter(e => e.targetPlayId ? e.targetPlayId === this.playId : e.affectedPlayer === this.controller);

    // Check for effects that prevent abilities
    for (const effect of currentEffects) {
      if (effect.targetPlayId && effect.targetPlayId !== this.playId) continue;

      switch (effect.cardId) {
        case "SOR_138": //Force Lightning
        case "JTL_018": //Kazuda Xiono
        case "JTL_244": //There Is No Escape
        case "LOF_202": //Mind Trick
        case "LAW_132": //The Tree Remembers
        case "SEC_157_blank": //One Way Out
        case CONDEMN_BLANK: //Condemn — while attacking (granted abilities too: it can't gain any)
          return true;
        default: break;
      }
    }

    // Check for upgrades that prevent abilities
    const upgrades = this.upgrades || [];
    let ignoredUpgrade = 0;
    for (const upgrade of upgrades) {
      //in case of Imprisoned, upgrade are added before all triggers, we need to ignore it for Krayt Dragon
      if(ignoreFirstCardId !== "" && upgrade.cardId === ignoreFirstCardId && ignoredUpgrade === 0) {
        ignoredUpgrade++;
        continue;
      }

      switch (upgrade.cardId) {
        case "SHD_072"://Imprisoned
        case "LOF_054"://Exiled From The Force (loses all except Grit)
          return true;
        default: break;
      }
    }

    if (this.IsLeader() && LeaderAbilitiesIgnored()) {
      return true;
    }

    return false;
  }

  CurrentPower(isAttacking: boolean = false, isDefending: boolean = false): number {
    // A unit's power can never be reduced below 0. Without this, a debuffed unit (e.g. Nowhere
    // to Hide on a 1-power unit) attacking a base would HEAL it — dealBaseDamage does `+= amount`.
    return Math.max(0, this.UnflooredPower(isAttacking, isDefending));
  }

  /**
   * Power with every modifier summed but before the 0 floor. Only the stat badge wants this: a
   * Weakness –1 on a 0-power unit is still a real –1 (it offsets Raid), so the badge must show it.
   */
  UnflooredPower(isAttacking: boolean = false, isDefending: boolean = false): number {
    let power = CardPower(this.cardId) || 0;
    // The "printed power is considered to be N" overrides replace the printed value BEFORE any
    // modifier is added. A unit-specific one (Size Matters Not on this unit) wins over a blanket one.
    if (this.ProtectorOfFeluciaActive()) power = 7; // LAW_036 Obi-Wan Kenobi
    if (this.HasUpgrade("LOF_056")) { //Size Matters Not
      power = 5;
    }

    // Check for undeployed leader abilities that grant passive power buff to this unit
    const leader = GetLeaderForPlayer(this.controller);
    if (!leader.deployed && !LeaderAbilitiesIgnored()) {
      switch (leader.cardId) {
        case "SOR_001": //Director Krennic - Aspiring to Authority
          power += this.damage > 0 ? 1 : 0;
          break;
      }
    }

    // SEC_212 Libertine — +1/+0 for each captured card it's guarding.
    // SEC_112 Orn Free Taa — +1/+0 for each Law card in your discard pile.
    if (this.cardId === "SEC_212" && !this.LostAbilities()) power += this.captives.length;
    if (this.cardId === "SEC_112" && !this.LostAbilities()) {
      const gs = GetGame()?.currentGameState;
      if (gs) power += (this.controller === 1 ? gs.player1 : gs.player2).discard.filter(c => TraitContains(c.cardId, "Law", this.controller)).length;
    }

    // Check for other units that buff power
    for(const unit of GetUnitsForPlayer(this.controller)) {
      if (Unit.FromInterface(unit).LostAbilities()) continue;
      const isOtherUnit = unit.playId !== this.playId;
      switch (unit.cardId) {
        case "SOR_001": //Director Krennic - Aspiring to Authority
          power += this.damage > 0 ? 1 : 0;
          break;
        case "SHD_008": //Boba Fett - Daimyo
          power += isOtherUnit && HasKeyword(this.cardId, "Any", this.playId, this.controller) ? 1 : 0;
          break;
        case "SOR_230": // General Veers — other friendly Imperial units get +1/+1
          power += isOtherUnit && TraitContains(this.cardId, "Imperial", this.controller, this.playId) ? 1 : 0;
          break;
        case "SOR_242": // General Dodonna — other friendly Rebel units get +1/+1
          power += isOtherUnit && TraitContains(this.cardId, "Rebel", this.controller, this.playId) ? 1 : 0;
          break;
        case "SOR_100": // Wedge Antilles — each friendly VEHICLE unit gets +1/+1
          power += TraitContains(this.cardId, "Vehicle", this.controller, this.playId) ? 1 : 0;
          break;
        case "TWI_094": // Shaak Ti — each friendly token unit gets +1/+0
          power += this.IsTokenUnit() ? 1 : 0;
          break;
        case "SHD_001": // Gar Saxon (deployed) — each friendly upgraded unit gets +1/+0
          power += this.upgrades.length > 0 ? 1 : 0;
          break;
        case "TWI_114": //Clone Commander Cody - Commanding the 212th
          power += IsCoordinateActive(this.controller) && isOtherUnit ? 1 : 0;
          break;
        case "TWI_011": // Ahsoka Tano (deployed) — Coordinate: this unit gets +2/+0
          power += (!isOtherUnit && IsCoordinateActive(this.controller)) ? 2 : 0;
          break;
        case "LOF_007": //Avar Kriss (deployed) — while the Force is with you, this unit gets +4/+0
          power += (!isOtherUnit && HasTheForce(this.controller)) ? 4 : 0;
          break;
        default: break;
      }
    }

    power += selfStatBonus(this) + supremacyBonus(this) + fulcrumBonus(this);
    power += selfPowerOnlyBonus(this);
    power += huxAuraBonus(this);
    power += landingPadBonus(this);
    power += friendlyAuraBonus(this);
    power -= enemyAuraDebuff(this);
    power -= friendlyAuraDebuff(this);
    power -= enemyDamagePowerDebuff(this);

    // Gar Saxon (SHD_001) grants friendly upgraded units +1/+0 from the leader zone too. When he is
    // deployed he is caught by the loop above; when undeployed his aura still applies from the zone.
    if (this.upgrades.length > 0 && !LeaderAbilitiesIgnored()) {
      const leaderCtrl = GetLeaderForPlayer(this.controller);
      if (leaderCtrl.cardId === "SHD_001" && !leaderCtrl.deployed) {
        power += 1;
      }
    }

    for(const currentEffect of GetCurrentEffectsForPlayer(this.controller)) {
      if (currentEffect.targetPlayId && currentEffect.targetPlayId !== this.playId) continue;

      switch(currentEffect.cardId) {
        case PHASE_STAT_MOD: // generic +X/+X or –X/–X for this phase
          power += currentEffect.value ?? 0;
          break;
        // TWI_110 Huyang — "While THIS UNIT is in play, the chosen unit gets +2/+2." The grant is
        // conditional on Huyang still being around, so the effect is re-checked here rather than
        // being torn down when he leaves.
        case "TWI_110":
          power += GetUnitsForPlayer(this.controller).some(
            u => u.cardId === "TWI_110" && !Unit.FromInterface(u).LostAbilities(),
          ) ? 2 : 0;
          break;
        // LOF_191 BD-1 — "While this unit is in play, the chosen unit gets +1/+0" (and Saboteur, in saboteur.ts).
        case "LOF_191":
          power += BD1GrantActive(currentEffect) ? 1 : 0;
          break;
        case POWER_MOD: // generic +X/+0 or –X/–0 (HP untouched — see TotalHP, which ignores it)
          power += currentEffect.value ?? 0;
          break;
        case "SOR_103": //Rebel Assault
          power += 1;
          break;
        // IC27_019 Soulless One — the chosen enemy ground unit gets –3/–0 WHILE a Soulless One of the
        // opposing side is in play. Re-checked live, so it ends when she leaves or loses abilities.
        case "IC27_019":
          power -= GetUnitsForPlayer(this.controller === 1 ? 2 : 1)
            .some(s => s.cardId === "IC27_019" && !Unit.FromInterface(s).LostAbilities()) ? 3 : 0;
          break;
        case "SOR_168": //Precision Fire
          power += TraitContains(this.cardId, "Trooper", this.controller, this.playId) ? 2 : 0;
          break;
        case "SOR_227": // Snowtrooper Lieutenant
        case "SHD_236":
          power += 2;
          break;
        case "SHD_008": //Boba Fett - Daimyo
          power += 1;
          break;
        case "SOR_150": //Heroic Sacrifice
          power += 2;
          break;
        case "IC27_134": // reprint of SHD_179
        case "SHD_179": //Desperate Attack
          power += 2;
          break;
        case "SOR_106_3": power += 3; break; // Attack Pattern Delta
        case "SOR_106_2": power += 2; break;
        case "SOR_106_1": power += 1; break;
        case "SOR_092": // Overwhelming Barrage
          if (currentEffect.targetPlayId === this.playId) power += 2;
          break;
        case "JTL_106": power += 1; break; // Unity of Purpose
        case "SOR_124": // Tactical Advantage +2/+2 Phase
        case "TWI_124": power += 2; break; // Tactical Advantage (TWI reprint)
        case "SOR_051": power -= (currentEffect.value ?? 3); break; // Luke Skywalker –3/–3 or –6/–6 Phase
        case "SOR_076": power -= 2; break; // Make an Opening –2/–2 Phase
        case "SOR_054": power -= 2; break; // Jedi Lightsaber –2/–2 Phase (conditional Force On Attack)
        case "SOR_116": power += 2; break; // Steadfast Battalion +2/+2 Phase
        case "SOR_216": power -= 4; break; // Disarm –4/+0 Phase
        case "SOR_028": power -= 4; break; // Jedha City base Epic Action –4/–0 Phase
        case "IC27_175": // reprint of SOR_217
        case "SOR_217": power += 1; break; // Shoot First +1/+0 ForAttack
        case "TWI_014": power += 1; break; // Asajj Ventress +1/+0 ForAttack (event played this phase)
        case "SOR_220": // Surprise Strike (SOR)
        case "SHD_231": power += 3; break; // Surprise Strike (SHD) — same card, two printings
        case "JTL_177": power += 2; break; // Stay on Target +2/+0 ForAttack
        case "JTL_156": power += 4; break; // Trench Run +4/+0 ForAttack
        case "SOR_240": power += 2; break; // Fleet Lieutenant +2/+0 ForAttack
        case "TWI_012_action": power += 2; break; // Anakin Skywalker leader Action +2/+0 ForAttack (vs a unit)
        case "TWI_011_action": power += 1; break; // Ahsoka Tano leader Action +1/+0 for this attack
        case "SOR_012_action": power += 1; break; // IG-88 leader Action +1/+0 (more units than defender)
        default: break;
      }
    }

    for (const upgrade of this.upgrades) {
      power += UpgradePowerOf(upgrade.cardId);
      // TWI_122 Squad Support — attached unit gains "+1/+1 for each Trooper unit you control".
      // "You" is the attached unit's CONTROLLER, and the count is live: it moves as Troopers
      // enter and leave play. (HP half in TotalHP.)
      if (upgrade.cardId === "TWI_122") power += squadSupportCount(this);
      // JTL_093 Nien Nunb piloting — "Attached unit gets +1/+0 for each other friendly Pilot unit
      // and upgrade." Power only, so there is no TotalHP half.
      if (upgrade.cardId === "JTL_093") power += otherFriendlyPilotCount(this.controller, upgrade.playId);
    }

    // SEC_011 Governor Pryce (deployed) — "This unit gets +1/+0 for each ready friendly token
    // unit." Live and READY-sensitive: the bonus drops as tokens exhaust and returns when they
    // ready, so it is computed here rather than stored as an effect.
    if (this.cardId === "SEC_011" && !this.LostAbilities()) {
      power += GetUnitsForPlayer(this.controller)
        .filter(u => u.ready && Unit.FromInterface(u).IsTokenUnit()).length;
    }

    if (this.cardId === "SHD_056" && this.upgrades.length > 0 && !this.LostAbilities()) {
      power += 1;
    }

    // Peppi Bow — "While this unit is upgraded, she gets +1/+1." A while-condition, so it pays
    // once however many upgrades she carries. (HP half in TotalHP.)
    if (this.cardId === "HMW_073" && this.upgrades.length > 0 && !this.LostAbilities()) {
      power += 1;
    }

    // Carrion Spike — "For each upgrade on YOUR BASE, this unit gets +1/+0 and gains Restore 1."
    // Per upgrade, not a flat bonus; the Restore half lives in the Restore dictionary.
    if (this.cardId === "HMW_066" && !this.LostAbilities()) {
      const gs066 = GetGame()?.currentGameState;
      if (gs066) {
        const p066 = this.controller === 1 ? gs066.player1 : gs066.player2;
        power += (p066.base.upgrades ?? []).length;
      }
    }

    // JTL_141 IG-88 (Murderous Phlutdroid) — "While an enemy unit is damaged, this unit gets +3/+0."
    // Printed on him, and granted to the Vehicle he pilots.
    if ((this.cardId === "JTL_141" || this.upgrades.some(u => u.cardId === "JTL_141")) && !this.LostAbilities()
      && GetUnitsForPlayer(this.controller === 1 ? 2 : 1).some(u => u.damage > 0)) {
      power += 3;
    }

    // TWI_130 Bo-Katan Kryze (Death Watch Lieutenant) — "While you control another Trooper unit, this
    // unit gets +1/+0."
    if (this.cardId === "TWI_130" && !this.LostAbilities()
      && GetUnitsForPlayer(this.controller).some(u => u.playId !== this.playId && TraitContains(u.cardId, "Trooper", this.controller, u.playId))) {
      power += 1;
    }

    // Wroshyr Rebel — "This unit gets +1/+0 for every 2 resources you control." Ready or exhausted,
    // rounded down.
    if (this.cardId === "HMW_133" && !this.LostAbilities()) {
      const gs133 = GetGame()?.currentGameState;
      if (gs133) power += Math.floor((this.controller === 1 ? gs133.player1 : gs133.player2).resources.length / 2);
    }

    // Black One — "While this unit is upgraded, it gets +1/+0."
    if (this.cardId === "JTL_147" && this.upgrades.length > 0 && !this.LostAbilities()) {
      power += 1;
    }

    // Doctor Aphra (deployed) — "While there are 5 or more different costs among cards in your
    // discard pile, this unit gets +3/+0."
    if (this.cardId === "SHD_015" && !this.LostAbilities() && DistinctCostsInDiscard(this.controller) >= 5) {
      power += 3;
    }

    // JTL_093 Nien Nunb in play — "This unit gets +1/+0 for each other friendly Pilot unit and
    // upgrade." He is a Pilot himself, so `this.playId` is what keeps him out of his own count.
    if (this.cardId === "JTL_093" && !this.LostAbilities()) {
      power += otherFriendlyPilotCount(this.controller, this.playId);
    }

    if (this.cardId === "JTL_249" && !this.LostAbilities()) {
      power += this.upgrades.filter(upg => TraitContains(upg.cardId, "Pilot", this.controller, upg.playId)).length;
    }

    // Resistance X-Wing — "While this unit has a Pilot on it, it gets +1/+1." (HP half in TotalHP.)
    if (this.cardId === "JTL_247" && !this.LostAbilities()
      && this.upgrades.some(upg => TraitContains(upg.cardId, "Pilot", this.controller, upg.playId))) {
      power += 1;
    }

    if (HasGrit(this.cardId, this.playId, this.controller) && !this.LostAbilities()) {
      power += this.damage;
    }

    if (!this.LostAbilities()) {
      // Seasoned Shoretrooper — SOR_081 and its SHD_083 reprint are the same card; HMW_256 Jedi
      // Interceptor prints the same text.
      if ((this.cardId === "SOR_081" || this.cardId === "SHD_083" || this.cardId === "HMW_256") && GetResources(this.controller).length >= 6) power += 2;
      if (this.cardId === "SOR_118") power += GetResources(this.controller).length; // 97th Legion
      // "While you have the initiative, this unit gets +2/+0." — Ardent Sympathizer, Warbird Stowaway,
      // Senator's Aide.
      if ((this.cardId === "SOR_161" || this.cardId === "SHD_086" || this.cardId === "SEC_108" || this.cardId === "IC27_088") && InitiativePlayer() === this.controller) power += 2;
      if (this.cardId === "TWI_142" && GetBaseDamage(this.controller) >= 15) power += 2; // Anakin's Interceptor
      if (this.cardId === "TWI_012") power += Math.floor(GetBaseDamage(this.controller) / 5); // Anakin Skywalker (leader unit)
      if (this.cardId === "TWI_010" && GetHand(this.controller).length >= 6) power += 2; // Pre Vizsla (leader unit)
      // TS26_07 Asajj Ventress (leader unit) — "While you've attacked with a token unit this phase".
      if (this.cardId === "TS26_07" && TokenUnitAttackedThisPhase(this.controller)) power += 2;
    }

    power += kananSurvivalBonus(this);
    power += whileAnotherUnitPowerBonus(this);

    // Kit Fisto (deployed leader) — "This unit gets +1/+0 for each other friendly Jedi unit."
    if (this.cardId === "LOF_011" && !this.LostAbilities()) {
      power += GetUnitsForPlayer(this.controller)
        .filter(u => u.playId !== this.playId && TraitContains(u.cardId, "Jedi", this.controller, u.playId))
        .length;
    }

    // War Juggernaut — "This unit gets +1/+0 for each damaged unit." (Any unit in play with damage,
    // both sides, including itself.) A constant ability, so it is lost if the unit loses abilities.
    if (this.cardId === "JTL_170" && !this.LostAbilities()) {
      power += [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)].filter(u => u.damage > 0).length;
    }

    // Executor — "This unit gets +1/+0 for each upgrade on other friendly units."
    if (this.cardId === "ASH_197" && !this.LostAbilities()) {
      power += GetUnitsForPlayer(this.controller)
        .filter(u => u.playId !== this.playId)
        .reduce((sum, u) => sum + u.upgrades.length, 0);
    }

    // Qi'ra (Master of Teräs Käsi) — "This unit gets –1/–0 for each card in your hand."
    // The final Math.max keeps her from going negative on a huge hand.
    if (this.cardId === "ASH_226" && !this.LostAbilities()) {
      power -= GetHand(this.controller).length;
    }

    // D'Qar Cargo Frigate — "This unit gets –1/–0 for each damage on it." Floored by the final Math.max.
    if (this.cardId === "JTL_052" && !this.LostAbilities()) {
      power -= this.damage;
    }

    // Kelleran Beq — "This unit gets +1/+0 for each other unit (friendly and enemy) with 0 power."
    // Reading another unit's CurrentPower can come straight back here (two Kellerans in play), so
    // the re-entrant call is served from the flat computation instead — see kelleranPowerDepth.
    if (this.cardId === "ASH_206" && !this.LostAbilities() && kelleranPowerDepth === 0) {
      kelleranPowerDepth++;
      try {
        power += [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]
          .filter(u => u.playId !== this.playId)
          .filter(u => Unit.FromInterface(u).CurrentPower() === 0)
          .length;
      } finally {
        kelleranPowerDepth--;
      }
    }

    // Mandalorian Super Commandos — "While you control a leader unit, this unit gets +2/+0."
    // A leader deployed as a Pilot upgrade is a leader UPGRADE, not a leader unit, so this only
    // looks at the cardIds of units in the arena.
    if (this.cardId === "ASH_240" && !this.LostAbilities()
      && GetUnitsForPlayer(this.controller).some(u => CardIsLeader(u.cardId))) {
      power += 2;
    }

    // HMW_251 Blockade Ship — "Enemy ground units get –1/–0 while attacking." Power only, one per
    // active Ship (the source scan comes first so the arena check only runs while one is out).
    if (isAttacking && !isSpaceUnit(this)) {
      power -= GetUnitsForPlayer(this.controller === 1 ? 2 : 1)
        .filter(s => s.cardId === "HMW_251" && !Unit.FromInterface(s).LostAbilities()).length;
    }

    if (isAttacking) {
      // EffectiveRaid folds in HMW_001 Asajj Ventress's replacement: with "replace Restore with
      // Raid" active the unit's Restore is ADDED here, and with the other direction its Raid is
      // zero. Read live, which is what makes "any Raid it has OR GAINS" work.
      power += EffectiveRaid(this.cardId, this.playId, this.controller);
    }

    // HMW_129 Child of Dathomir — "While you control 3 or more units (including this one), this
    // unit gets +2/+0." Every unit counts: ground, space, leader units, tokens.
    if (this.cardId === "HMW_129" && !this.LostAbilities() && GetUnitsForPlayer(this.controller).length >= 3) {
      power += 2;
    }

    // HMW_212 The Chieftain — "While a friendly Tusken unit is defending, it gets +1/+0 for each
    // Raid it has." The Chieftain is a Tusken himself, so he is covered. Read live off the unit's
    // effective Raid, which already folds in every grant (and Asajj's Restore swap).
    if (isDefending && TraitContains(this.cardId, "Tusken", this.controller, this.playId)
        && GetUnitsForPlayer(this.controller).some(c => c.cardId === "HMW_212" && !Unit.FromInterface(c).LostAbilities())) {
      power += EffectiveRaid(this.cardId, this.playId, this.controller);
    }

    // HMW_083 Batcher — "This unit gets +1/+0 while defending."
    if (isDefending && this.cardId === "HMW_083" && !this.LostAbilities()) {
      power += 1;
    }

    // ASH_125 Stolen Eta Shuttle — "While you have the initiative, this unit gets +2/+0."
    if (this.cardId === "ASH_125" && InitiativePlayer() === this.controller && !this.LostAbilities()) {
      power += 2;
    }

    // TWI_028 Petranaki Arena — "Each leader unit you control gets +1/+0."
    if (this.LeaderUnitOnBase("TWI_028")) power += 1;

    // Concord Dawn Interceptors — "This unit gets +2/+0 while defending."
    if (isDefending && (this.cardId === "SHD_042" || this.cardId === "IC27_036") && !this.LostAbilities()) {
      power += 2;
    }

    // LOF_049 Jedi Guardian — "While this unit is defending, it gets +2/+0."
    if (isDefending && this.cardId === "LOF_049" && !this.LostAbilities()) {
      power += 2;
    }
    // IC27_126 Saw Gerrera — "double another friendly unit's power for this phase". A multiplier,
    // so it applies after every +/- above (Raid included), and two doubles make ×4. Doubling before
    // CurrentPower's floor is the same as after it: a negative sum stays negative and floors to 0.
    const doublings = GetCurrentEffectsForPlayer(this.controller)
      .filter(e => e.cardId === "IC27_126" && e.targetPlayId === this.playId).length;
    return power * 2 ** doublings;
  }

  CurrentHP(): number {
    return this.TotalHP() - this.damage;
  }

  /**
   * LAW_036 Obi-Wan Kenobi (Protector of Felucia) — "While you control 7 or more units, their printed
   * power is considered to be 7 and printed HP is considered to be 7." True when this unit's
   * controller has a live Obi-Wan and at least 7 units (tokens and leader units included).
   */
  private ProtectorOfFeluciaActive(): boolean {
    const units = GetUnitsForPlayer(this.controller);
    if (units.length < 7) return false;
    return units.some(u => u.cardId === "LAW_036" && !Unit.FromInterface(u).LostAbilities());
  }

  /** A leader unit whose controller's base is `baseCardId` (Pau City, Petranaki Arena). */
  private LeaderUnitOnBase(baseCardId: string): boolean {
    const gs = GetGame()?.currentGameState;
    if (!gs) return false;
    const base = this.controller === 1 ? gs.player1.base : gs.player2.base;
    return base.cardId === baseCardId && IsLeaderUnit(this);
  }

  TotalHP(): number {
    let hp = CardHp(this.cardId) || 0;
    if (this.ProtectorOfFeluciaActive()) hp = 7; // LAW_036 Obi-Wan Kenobi
    if (this.HasUpgrade("LOF_056")) { //Size Matters Not
      hp = 5;
    }
    // TWI_019 Pau City — "Each leader unit you control gets +0/+1."
    if (this.LeaderUnitOnBase("TWI_019")) hp += 1;

    // LAW_126 Adventurer Sniper Rifle — "Its printed HP is considered to be 1 for this phase."
    if (GetGame()?.currentGameState.currentEffects.some(e => e.cardId === "LAW_126" && e.targetPlayId === this.playId)) hp = 1;

    for(const unit of GetUnitsForPlayer(this.controller)) {
      if (Unit.FromInterface(unit).LostAbilities()) continue;
      const isOtherUnit = unit.playId !== this.playId;
      switch (unit.cardId) {
       case "TWI_114": //Clone Commander Cody - Commanding the 212th
          hp += IsCoordinateActive(this.controller) && isOtherUnit ? 1 : 0;
          break;
        case "SEC_009": // Mon Mothma (deployed) — each other friendly Official unit gets +0/+1
          hp += isOtherUnit && TraitContains(this.cardId, "Official", this.controller, this.playId) ? 1 : 0;
          break;
        case "TWI_007": // Captain Rex (deployed) — each other friendly Trooper unit gets +0/+1
          hp += isOtherUnit && TraitContains(this.cardId, "Trooper", this.controller, this.playId) ? 1 : 0;
          break;
        case "SOR_230": // General Veers — other friendly Imperial units get +1/+1
          hp += isOtherUnit && TraitContains(this.cardId, "Imperial", this.controller, this.playId) ? 1 : 0;
          break;
        case "SOR_242": // General Dodonna — other friendly Rebel units get +1/+1
          hp += isOtherUnit && TraitContains(this.cardId, "Rebel", this.controller, this.playId) ? 1 : 0;
          break;
        case "SOR_100": // Wedge Antilles — each friendly VEHICLE unit gets +1/+1
          hp += TraitContains(this.cardId, "Vehicle", this.controller, this.playId) ? 1 : 0;
          break;
        case "IC27_034": // Obi-Wan's Interceptor — other friendly Republic units get +0/+1
          hp += isOtherUnit && !Unit.FromInterface(unit).LostAbilities()
            && TraitContains(this.cardId, "Republic", this.controller, this.playId) ? 1 : 0;
          break;
        default: break;
       }
    }

    hp += selfStatBonus(this) + supremacyBonus(this) + fulcrumBonus(this);
    hp += friendlyAuraBonus(this);
    hp += sentinelHpAuraBonus(this);
    hp -= enemyAuraDebuff(this);
    hp -= friendlyAuraDebuff(this);

    for (const upgrade of this.upgrades) {
      hp += UpgradeHpOf(upgrade.cardId);
      // TWI_122 Squad Support — the +0/+1 half of "+1/+1 for each Trooper unit you control".
      if (upgrade.cardId === "TWI_122") hp += squadSupportCount(this);
      // JTL_150 Biggs Darklighter — "If attached unit is a Transport, it gets +0/+1." His other
      // two conditional grants (Overwhelm on a Fighter, Grit on a Speeder) live in the keyword
      // dictionaries; this is the stat-only third.
      if (upgrade.cardId === "JTL_150" && TraitContains(this.cardId, "Transport", this.controller, this.playId)) {
        hp += 1;
      }
    }

    if (this.cardId === "SHD_056" && this.upgrades.length > 0) {
      hp += 1;
    }

    // TWI_092 Admiral Yularen (Advising Caution) — "Each other friendly Heroism unit gets +0/+1."
    if (CardAspects(this.cardId).includes("Heroism")) {
      hp += GetUnitsForPlayer(this.controller).filter(u => u.cardId === "TWI_092" && u.playId !== this.playId
        && !Unit.FromInterface(u).LostAbilities()).length;
    }

    // Emperor's Royal Guard — "While you control Emperor Palpatine (as a leader or unit), this unit
    // gets +0/+1." Any printing with that title, in the leader zone or in play.
    if (this.cardId === "SOR_082" && !this.LostAbilities() && PlayerControlsCardWithTitle(this.controller, "Emperor Palpatine")) {
      hp += 1;
    }

    // Peppi Bow — the HP half of "While this unit is upgraded, she gets +1/+1."
    if (this.cardId === "HMW_073" && this.upgrades.length > 0 && !this.LostAbilities()) {
      hp += 1;
    }

    // Resistance X-Wing — "While this unit has a Pilot on it, it gets +1/+1." (Power half above.)
    if (this.cardId === "JTL_247" && !this.LostAbilities()
      && this.upgrades.some(upg => TraitContains(upg.cardId, "Pilot", this.controller, upg.playId))) {
      hp += 1;
    }

    if (this.cardId === "SOR_118" && !this.LostAbilities()) {
      hp += GetResources(this.controller).length; // 97th Legion
    }

    hp += kananSurvivalBonus(this);

    for (const effect of GetCurrentEffectsForPlayer(this.controller)) {
      if (effect.targetPlayId && effect.targetPlayId !== this.playId) continue;
      switch (effect.cardId) {
        case PHASE_STAT_MOD: hp += effect.value ?? 0; break; // generic +X/+X or –X/–X for this phase
        case "TWI_110": // Huyang — the HP half of his +2/+2, gated on him still being in play.
          hp += GetUnitsForPlayer(this.controller).some(
            u => u.cardId === "TWI_110" && !Unit.FromInterface(u).LostAbilities(),
          ) ? 2 : 0;
          break;
        case HP_MOD: hp += effect.value ?? 0; break; // generic +0/+X or –0/–X (power untouched)
        case "SOR_106_3": hp += 3; break; // Attack Pattern Delta
        case "SOR_106_2": hp += 2; break;
        case "SOR_106_1": hp += 1; break;
        case "SOR_092": // Overwhelming Barrage
          if (effect.targetPlayId === this.playId) hp += 2;
          break;
        case "SOR_124": // Tactical Advantage +2/+2 Phase
        case "TWI_124": hp += 2; break; // Tactical Advantage (TWI reprint)
        case "SOR_051": hp -= (effect.value ?? 3); break; // Luke Skywalker –3/–3 or –6/–6 Phase
        case "SOR_076": hp -= 2; break; // Make an Opening –2/–2 Phase
        case "SOR_054": hp -= 2; break; // Jedi Lightsaber –2/–2 Phase
        case "SOR_116": hp += 2; break; // Steadfast Battalion +2/+2 Phase
        case "JTL_106": hp += 1; break; // Unity of Purpose
      }
    }

    return hp;
  }

  HasUpgrade(cardId: string): boolean {
    return this.upgrades.some(u => u.cardId === cardId);
  }

  HasBounty(): boolean {
    if (CountBounties(this.cardId) > 0) return true;
    if (this.upgrades.some(u => CountBounties(u.cardId) > 0)) return true;
    for (const effect of GetCurrentEffectsForPlayer(this.controller)) {
      if (effect.targetPlayId && effect.targetPlayId !== this.playId) continue;

      switch (effect.cardId) {
        case "SHD_006"://Jabba The Hutt - His High Exaltness's
        case "SHD_031"://The Client - Dictated by Discretion
          return true;
        default: break;
      }
    }

    return false;
  }

  CanUseLimitedAbility(): boolean {
    return this.numUses > 0;
  }
}

/**
 * True when this unit sits in the Space arena.
 *
 * Reads where the unit actually IS, not where its card would have entered: a unit moved between
 * arenas (HMW_050 Low Altitude Combat) keeps its printed arena, so CardArena would still call a
 * grounded starfighter a space unit.
 */
function isSpaceUnit(unit: UnitInterface): boolean {
  const gs = GetGame()?.currentGameState ?? null;
  const live = gs ? UnitArenaOf(gs, unit.playId) : null;
  return (live ?? CardArena(unit.cardId) ?? "Ground") === "Space";
}

/**
 * The number of OTHER friendly space units — the count JTL_115 Clone Combat Squadron scales on
 * and the condition JTL_085 Victor Leader's aura reads.
 */
function otherFriendlySpaceUnitCount(unit: Unit): number {
  return GetUnitsForPlayer(unit.controller)
    .filter(u => u.playId !== unit.playId && isSpaceUnit(u))
    .length;
}

/**
 * "…for each other friendly Pilot unit and upgrade." Counts BOTH friendly units carrying the Pilot
 * trait AND friendly Pilot upgrades attached to any friendly unit.
 *
 * `selfPlayId` is what "other" excludes: the unit's own playId when read for JTL_093 in play, or
 * the UPGRADE's playId when read for the unit it is piloting — in that case Nien Nunb is the
 * upgrade, so he must not count himself toward his host's bonus.
 *
 * Distinct from WHILE_ANOTHER_UNIT_POWER_BONUS above, which is a once-only while-condition; this
 * one scales with the count.
 */
function otherFriendlyPilotCount(controller: PlayerId, selfPlayId: string): number {
  let count = 0;
  for (const u of GetUnitsForPlayer(controller)) {
    if (u.playId !== selfPlayId && TraitContains(u.cardId, "Pilot", controller, u.playId)) count += 1;
    for (const upgrade of u.upgrades ?? []) {
      if (upgrade.playId !== selfPlayId && TraitContains(upgrade.cardId, "Pilot", u.controller, upgrade.playId)) count += 1;
    }
  }
  return count;
}

/**
 * Stat bonuses a unit grants ITSELF from its own printed text, returned as a single amount added
 * to both power and HP. Kept in one helper called from CurrentPower and TotalHP so a +X/+X can
 * never end up applied to only one half.
 */
/** LOF_089 Supremacy — "Other friendly Vehicle units get +6/+6." One +6/+6 per Supremacy out. */
/**
 * LAW_150 Fulcrum — attached unit gains the Rebel trait and "Each other friendly Rebel unit gets +2/+2."
 * +2/+2 per Fulcrum on each OTHER friendly unit, for a Rebel.
 */
function fulcrumBonus(unit: Unit): number {
  if (!TraitContains(unit.cardId, "Rebel", unit.controller, unit.playId)) return 0;
  return GetUnitsForPlayer(unit.controller)
    .filter(u => u.playId !== unit.playId && !Unit.FromInterface(u).LostAbilities())
    .reduce((n, u) => n + 2 * u.upgrades.filter(x => x.cardId === "LAW_150").length, 0);
}

/** HMW_271 Landing Pad — attached base gains "Friendly space units get +1/+0." One per Landing Pad on the base. */
function landingPadBonus(unit: Unit): number {
  const game = GetGame();
  if (!game) return 0;
  const p = unit.controller === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  if (!p.spaceArena.some(u => u.playId === unit.playId)) return 0;
  return (p.base.upgrades ?? []).filter(u => u.cardId === "HMW_271").length;
}

function supremacyBonus(unit: Unit): number {
  if (!TraitContains(unit.cardId, "Vehicle", unit.controller, unit.playId)) return 0;
  return 6 * GetUnitsForPlayer(unit.controller).filter(u => u.cardId === "LOF_089" && u.playId !== unit.playId
    && !Unit.FromInterface(u).LostAbilities()).length;
}

function selfStatBonus(unit: Unit): number {
  if (unit.LostAbilities()) return 0;
  switch (unit.cardId) {
    // TWI_090 Echo — "Coordinate — This unit gets +2/+2." Coordinate turns on at 3+ friendly units.
    // TS26_50 General Grievous — "This unit gets +1/+1 for each resource you control."
    case "TS26_50": {
      const gs = GetGame()?.currentGameState;
      return gs ? (unit.controller === 1 ? gs.player1 : gs.player2).resources.length : 0;
    }
    case "TWI_090":
      return IsCoordinateActive(unit.controller) ? 2 : 0;
    // TWI_240 332nd Stalwart — "Coordinate — This unit gets +1/+1."
    case "TWI_240":
      return IsCoordinateActive(unit.controller) ? 1 : 0;
    // LOF_062 Axe Woves — "This unit gets +1/+1 for each upgrade on him."
    case "LOF_062":
      return unit.upgrades.length;
    // JTL_115 Clone Combat Squadron — "+1/+1 for each other friendly space unit."
    case "JTL_115":
      return otherFriendlySpaceUnitCount(unit);
    // TWI_058 Padawan Starfighter — "While you control a Force unit OR a Force UPGRADE, +1/+1."
    // The upgrade half counts a Force upgrade attached anywhere on your board, including to a
    // unit that is not itself a Force unit.
    case "TWI_058":
    case "LOF_060": // Padawan Starfighter (LOF printing) — same text
      return GetUnitsForPlayer(unit.controller).some(
        u => TraitContains(u.cardId, "Force", unit.controller, u.playId)
          || (u.upgrades ?? []).some(up => TraitContains(up.cardId, "Force", u.controller, up.playId)),
      ) ? 1 : 0;
    default:
      return 0;
  }
}

/**
 * Power-only self bonuses. Sibling of selfStatBonus above, which moves power AND HP in lockstep —
 * these cards print a +X/+0, so they cannot live there.
 */
function selfPowerOnlyBonus(unit: Unit): number {
  if (unit.LostAbilities()) return 0;
  // ASH_010 Bo-Katan Kryze (deployed) — "OTHER friendly Mandalorian units get +1/+0." A power-only
  // aura from a unit, so it is applied to every Mandalorian rather than listed per card.
  let bonus = 0;
  if (TraitContains(unit.cardId, "Mandalorian", unit.controller, unit.playId)) {
    bonus += GetUnitsForPlayer(unit.controller).filter(
      u => u.cardId === "ASH_010" && u.playId !== unit.playId && !Unit.FromInterface(u).LostAbilities(),
    ).length;
  }
  // TWI_042 Barriss Offee — "Each friendly unit that was healed this phase gets +1/+0."
  if (GetCurrentEffectsForPlayer(unit.controller).some(e => e.cardId === UNIT_HEALED && e.targetPlayId === unit.playId)) {
    bonus += GetUnitsForPlayer(unit.controller).filter(u => u.cardId === "TWI_042" && !Unit.FromInterface(u).LostAbilities()).length;
  }
  // TS26_13 Darth Sidious — "Each other friendly Separatist unit gets +1/+0."
  if (TraitContains(unit.cardId, "Separatist", unit.controller, unit.playId)) {
    bonus += GetUnitsForPlayer(unit.controller).filter(u => u.cardId === "TS26_13" && u.playId !== unit.playId && !Unit.FromInterface(u).LostAbilities()).length;
  }
  // LOF_237 The Son — "While the Force is with you, each friendly unit gets +2/+0."
  if (HasTheForce(unit.controller)) {
    bonus += 2 * GetUnitsForPlayer(unit.controller).filter(u => u.cardId === "LOF_237" && !Unit.FromInterface(u).LostAbilities()).length;
  }
  switch (unit.cardId) {
    case "LOF_083": { // Captain Enoch — +1/+0 for each Trooper unit in your discard pile.
      const gs083 = GetGame()?.currentGameState;
      if (!gs083) return bonus;
      return bonus + (unit.controller === 1 ? gs083.player1 : gs083.player2).discard
        .filter(c => CardType(c.cardId) === "Unit" && TraitContains(c.cardId, "Trooper", unit.controller)).length;
    }
    case "SEC_114": // Kino Loy — +1/+0 for each other exhausted friendly unit.
      return bonus + GetUnitsForPlayer(unit.controller).filter(u => u.playId !== unit.playId && !u.ready).length;
    case "LOF_153": // Paz Vizsla — +2/+0 for each damage on him.
      return bonus + 2 * unit.damage;
    case "LOF_233": // Scimitar — while damaged, +3/+0.
      return bonus + (unit.damage > 0 ? 3 : 0);
    case "LOF_244": { // Jedi Vector — +1/+0 with another Jedi unit, +1/+0 with a Lightsaber upgrade.
      const gs244 = GetGame()?.currentGameState;
      const jedi = GetUnitsForPlayer(unit.controller)
        .some(u => u.playId !== unit.playId && TraitContains(u.cardId, "Jedi", unit.controller, u.playId));
      const saber = !!gs244 && UpgradeEntriesYouControl(gs244, unit.controller)
        .some(u => TraitContains(u.cardId, "Lightsaber", unit.controller));
      return bonus + (jedi ? 1 : 0) + (saber ? 1 : 0);
    }
    case "SEC_151": { // Kazuda Xiono — +2/+0 while you control fewer resources than an opponent.
      const opponent151 = unit.controller === 1 ? 2 : 1;
      return bonus + (GetResources(unit.controller).length < GetResources(opponent151).length ? 2 : 0);
    }
    // JTL_256 Swarming Vulture Droid — "+1/+0 for each other friendly Swarming Vulture Droid."
    // Counted by name, so a promo printing of the same card counts too.
    case "JTL_256":
      return bonus + GetUnitsForPlayer(unit.controller).filter(
        u => u.playId !== unit.playId && CardTitle(u.cardId) === "Swarming Vulture Droid",
      ).length;
    // HMW_008 General Grievous (Separatist Warlord), deployed — "While you control more units than an
    // opponent, this unit gets +3/+0." Strictly more; read live, so it switches on and off.
    case "HMW_008": {
      const opponent = unit.controller === 1 ? 2 : 1;
      return bonus + (GetUnitsForPlayer(unit.controller).length > GetUnitsForPlayer(opponent).length ? 3 : 0);
    }
    // ASH_113 Mandalorian Flagship — "+1/+0 for each OTHER friendly Mandalorian unit."
    case "ASH_113":
      return bonus + otherFriendlyUnitsWithTrait(unit, "Mandalorian");
    // HMW_164 Chief Chirpa — "+1/+0 for each OTHER friendly Ewok unit."
    case "HMW_164":
      return bonus + otherFriendlyUnitsWithTrait(unit, "Ewok");
    // IC27_162 Chewbacca (Cool Backpack) — "While this unit is damaged, he gets +4/+0."
    case "IC27_162":
      return bonus + (unit.IsDamaged() ? 4 : 0);
    default:
      return bonus;
  }
}

/**
 * IC27_101 General Hux — "Each OTHER friendly First Order unit gets +1/+0 and gains Overwhelm."
 * Power-only (the Overwhelm half is in overwhelm.ts). Each Hux in play adds its own +1.
 */
function huxAuraBonus(unit: Unit): number {
  if (!TraitContains(unit.cardId, "First Order", unit.controller, unit.playId)) return 0;
  return GetUnitsForPlayer(unit.controller).filter(
    u => u.cardId === "IC27_101" && u.playId !== unit.playId && !Unit.FromInterface(u).LostAbilities(),
  ).length;
}

/** Friendly units OTHER than `unit` that have `trait` (read live, so granted/suppressed traits count). */
function otherFriendlyUnitsWithTrait(unit: Unit, trait: string): number {
  return GetUnitsForPlayer(unit.controller).filter(
    u => u.playId !== unit.playId && TraitContains(u.cardId, trait, unit.controller, u.playId),
  ).length;
}

/**
 * Stat bonuses OTHER friendly units grant `unit`, as a single amount added to both power and HP.
 * The switch-based loops above cover the older auras; new ones land here so the +X/+X halves
 * stay in lockstep. Unlike those loops, this one respects the SOURCE losing its abilities.
 *
 * JTL_085 Victor Leader — "Each other friendly space unit gets +1/+1."
 * LAW_139 Admiral Motti — "Friendly leader units get +2/+2."
 * HMW_141 Rex (Outserved His Purpose) — "Friendly units with no abilities get +1/+1."
 */
let tarkinDepth = 0;
function friendlyAuraBonus(unit: Unit): number {
  const friendly = GetUnitsForPlayer(unit.controller);
  const active = (u: UnitInterface) => !Unit.FromInterface(u).LostAbilities();
  let bonus = 0;

  // ASH_100 Gallius Rax — "Other friendly units with 2 or more different keywords get +2/+2."
  const raxes = friendly.filter(u => u.cardId === "ASH_100" && u.playId !== unit.playId && active(u)).length;
  if (raxes > 0 && CardKeywords(unit.cardId, unit.controller, unit.playId).size >= 2) bonus += raxes * 2;

  // Victor Leader: other friendly SPACE units only.
  if (isSpaceUnit(unit)) {
    bonus += friendly.filter(u => u.cardId === "JTL_085" && u.playId !== unit.playId && active(u)).length;
  }

  // Admiral Motti: friendly LEADER units. IsLeader() also covers a Vehicle carrying a pilot
  // leader — those print "Attached unit is a leader unit" on the leader's deployed side.
  if (unit.IsLeader()) {
    bonus += friendly.filter(u => u.cardId === "LAW_139" && u.playId !== unit.playId && active(u)).length * 2;
  }

  // Rex: friendly units with NO abilities. Not "other", but Rex prints text, so he never qualifies.
  // The source scan comes first so the no-abilities check only runs while a Rex is in play.
  const rexes = friendly.filter(u => u.cardId === "HMW_141" && active(u)).length;
  if (rexes > 0 && UnitHasNoAbilities(unit)) bonus += rexes;

  // IC27_023 Grand Moff Tarkin — "Each friendly unit with Sentinel gets +1/+1." Whether a unit HAS
  // Sentinel can itself read stats (a "5+ power" condition), which would read this aura back, so
  // the re-entrant call is served without it.
  if (tarkinDepth === 0) {
    const tarkins = friendly.filter(u => u.cardId === "IC27_023" && active(u)).length;
    if (tarkins > 0) {
      tarkinDepth++;
      try {
        if (HasSentinel(unit.cardId, unit.playId, unit.controller)) bonus += tarkins;
      } finally {
        tarkinDepth--;
      }
    }
  }

  // Padmé Amidala (IC27_083): "Other friendly Heroism units get +3/+3." The aspect is printed, so
  // it is read off the card.
  if (CardAspects(unit.cardId).includes("Heroism")) {
    bonus += friendly.filter(u => u.cardId === "IC27_083" && u.playId !== unit.playId && active(u)).length * 3;
  }

  return bonus;
}

/**
 * Auras an OPPONENT's units project onto `unit` — the mirror of the friendly-aura loops in
 * CurrentPower/TotalHP, which only ever scan the unit's own controller. Returns the total amount
 * to SUBTRACT from both power and HP.
 *
 * Kept as one helper called from both stat methods so a debuff can never apply to only one half.
 * Reads nothing but cardIds and LostAbilities(), so it cannot recurse back into stat calculation.
 *
 * SHD_037 Supreme Leader Snoke — "Each enemy non-leader unit gets –2/–2." Not arena-limited: a
 * ground Snoke still shrinks enemy space units.
 */
/**
 * Cards whose mere presence shrinks the OPPONENT's units — the ones enemyAuraDebuff reads.
 * Such a unit can defeat an enemy just by arriving (one already damaged past its newly reduced
 * HP), and nothing else in the play-a-card path re-checks HP, so completePlayCard sweeps when
 * this is true. Keep in sync with enemyAuraDebuff.
 */
export function ProjectsEnemyStatAura(cardId: string): boolean {
  return cardId === "SHD_037"  // Supreme Leader Snoke — each enemy non-leader unit gets –2/–2
    || cardId === "HMW_065";   // Clone of the Zillo Beast — OTHER FRIENDLY units get –2/–2
}

/** Troopers controlled by this unit's controller — TWI_122 Squad Support counts every one. */
// SEC_032 Kylo Ren's Command Shuttle — "Each friendly ground unit with Sentinel gets +0/+2." Guarded
// like Tarkin's aura: a conditional Sentinel may read stats, which would read this aura back.
let shuttleDepth = 0;
function sentinelHpAuraBonus(unit: Unit): number {
  if (shuttleDepth > 0) return 0;
  const shuttles = GetUnitsForPlayer(unit.controller)
    .filter(u => u.cardId === "SEC_032" && !Unit.FromInterface(u).LostAbilities()).length;
  if (shuttles === 0) return 0;
  const gs = GetGame()?.currentGameState;
  if (!gs || UnitArenaOf(gs, unit.playId) !== "Ground") return 0;
  shuttleDepth++;
  try {
    return HasSentinel(unit.cardId, unit.playId, unit.controller) ? 2 * shuttles : 0;
  } finally {
    shuttleDepth--;
  }
}
function squadSupportCount(unit: Unit): number {
  return GetUnitsForPlayer(unit.controller)
    .filter(u => TraitContains(u.cardId, "Trooper", unit.controller, u.playId))
    .length;
}

/**
 * HMW_065 Clone of the Zillo Beast — "OTHER friendly units get –2/–2."
 *
 * The mirror of enemyAuraDebuff, with two differences that follow from the printed text: it reads
 * the unit's OWN controller rather than the opponent, and there is no "non-leader" clause, so a
 * friendly leader unit is shrunk too. It spares only the Zillo itself.
 */
function friendlyAuraDebuff(unit: Unit): number {
  let debuff = 0;
  for (const ally of GetUnitsForPlayer(unit.controller)) {
    if (ally.cardId !== "HMW_065") continue;
    if (ally.playId === unit.playId) continue; // "OTHER friendly units"
    if (Unit.FromInterface(ally).LostAbilities()) continue;
    debuff += 2;
  }
  return debuff;
}

/**
 * JTL_226 Radiant VII (Ambassadors' Arrival) — "Each enemy non-leader unit gets –1/–0 for each
 * damage on it." Power only, so unlike enemyAuraDebuff it never touches HP. It reads the unit's own
 * damage and the enemy's cardIds, so it cannot recurse into stat calculation.
 */
function enemyDamagePowerDebuff(unit: Unit): number {
  if (unit.IsLeader() || unit.damage <= 0) return 0; // "each enemy NON-LEADER unit"
  const enemy: PlayerId = unit.controller === 1 ? 2 : 1;
  let radiants = 0;
  for (const foe of GetUnitsForPlayer(enemy)) {
    if (foe.cardId !== "JTL_226") continue;
    if (Unit.FromInterface(foe).LostAbilities()) continue;
    radiants += 1;
  }
  return radiants * unit.damage;
}

function enemyAuraDebuff(unit: Unit): number {
  if (unit.IsLeader()) return 0; // "each enemy NON-LEADER unit"
  const enemy: PlayerId = unit.controller === 1 ? 2 : 1;
  let debuff = 0;
  for (const foe of GetUnitsForPlayer(enemy)) {
    if (foe.cardId !== "SHD_037") continue;
    if (Unit.FromInterface(foe).LostAbilities()) continue;
    debuff += 2;
  }
  return debuff;
}

/**
 * LOF_004 Kanan Jarrus (deployed) — "While you control another Creature or Spectre unit, this unit
 * gets +2/+2." A while-condition, so it is worth +2 once however many such units are out.
 */
function kananSurvivalBonus(unit: Unit): number {
  if (unit.cardId !== "LOF_004" || unit.LostAbilities()) return 0;
  const hasOther = GetUnitsForPlayer(unit.controller).some(u =>
    u.playId !== unit.playId
    && (TraitContains(u.cardId, "Creature", unit.controller, u.playId)
      || TraitContains(u.cardId, "Spectre", unit.controller, u.playId)));
  return hasOther ? 2 : 0;
}

/**
 * "While you control another <X> unit, this unit gets +N/+0." A while-condition — worth the bonus
 * once, however many qualifying units are out — and power-only, so only CurrentPower reads it.
 *
 * `aspect` matches an aspect icon (Villainy, Aggression…), `trait` matches a printed trait, and
 * `minCost` matches a printed cost at or above N. Add a
 * row here rather than a case in CurrentPower; the whole family of these cards is data, not logic.
 */
const WHILE_ANOTHER_UNIT_POWER_BONUS: Record<string, { aspect?: string; trait?: string; minCost?: number; amount: number }> = {
  "LOF_081": { aspect: "Villainy", amount: 2 }, // Sith Legionnaire
  "HMW_107": { minCost: 3, amount: 2 },         // Stormtrooper Patrol — "another unit that costs 3 or more"
  // TWI_163 Relentless Rocket Droid — "While you control ANOTHER Trooper unit, +2/+0."
  TWI_163: { trait: "Trooper", amount: 2 },
};

function whileAnotherUnitPowerBonus(unit: Unit): number {
  const rule = WHILE_ANOTHER_UNIT_POWER_BONUS[unit.cardId];
  if (!rule || unit.LostAbilities()) return 0;
  const hasOther = GetUnitsForPlayer(unit.controller).some(u =>
    u.playId !== unit.playId
    && (rule.aspect ? CardAspects(u.cardId).includes(rule.aspect) : true)
    && (rule.trait ? TraitContains(u.cardId, rule.trait, unit.controller, u.playId) : true)
    && (rule.minCost !== undefined ? (CardCost(u.cardId) ?? 0) >= rule.minCost : true));
  return hasOther ? rule.amount : 0;
}
