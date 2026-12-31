import { NameBlanked } from "@/server/engine/named-cards";
import { UpgradeBlanked } from "@/server/engine/named-cards";
import { PlayerId } from "@/lib/engine/core-models";
import { AllGroundUnits, AllUnits, GetPlayer, AttackedThisPhasePlayIds, CanUnitAttack, CanDiscloseAnyOf, IsLeaderUnit, GetGame, GetHand, GetResources, GetUnitInPlay, GetUnitsForPlayer, HasTheForce, IsCoordinateActive, LeaderAbilitiesIgnored, PlayerHasCardsToSmuggle, PlayerHasUnitsInHand, SEC_004_ASPECTS, TraitContains, UpgradesYouControl, FriendlyTokenCardIds, UnitArenaOf } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";
import { CardCost, CardType, CardAspects } from "@/server/engine/card-db/generated";
import { HasFortify } from "@/server/engine/card-db/keyword-dictionaries.ts/fortify";
import { AllSpaceUnits, FightersReadyToAttack } from "@/server/engine/core-functions";
import { SharesKeyword } from "@/server/engine/card-db/keyword-dictionaries.ts/all-keywords";
import { PilotlessVehiclePlayIds } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { PilotingCost } from "@/server/engine/card-db/keyword-dictionaries.ts/piloting";
import { UnitsWithoutWeaknessToken } from "@/server/engine/token-helpers";
import { costIgnoringAspectPenalties, PlayableUnitHandIndices, spendableFor } from "@/server/engine/card-playability";

/**
 * Every unit (either side) whose power is below that of at least one unit `player` controls —
 * the legal targets for ASH_009 Ahsoka Tano's "choose a unit with less power than a friendly unit".
 */
export function WeakerThanAFriendlyUnitPlayIds(player: PlayerId): string[] {
  const friendlyPowers = GetUnitsForPlayer(player).map(u => Unit.FromInterface(u).CurrentPower());
  if (friendlyPowers.length === 0) return [];
  const strongestFriendly = Math.max(...friendlyPowers);
  return AllUnits()
    .filter(u => Unit.FromInterface(u).CurrentPower() < strongestFriendly)
    .map(u => u.playId);
}

/** SHD_017 Lando Calrissian's DEPLOYED Action is "use this ability only once each round". */
function LandoUsedThisRound(player: PlayerId): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.currentEffects.some(
    e => e.cardId === "SHD_017_usedThisRound" && e.affectedPlayer === player,
  );
}

export function ActionAbilities(cardId: string, player: PlayerId, playId?: string): string[] {
  const game = GetGame();
  if (!game) throw new Error("Game not found in ActionAbilities");
  const leader = player === 1
    ? game.currentGameState.player1.leader
    : game.currentGameState.player2.leader;
  const abilities: string[] = [];

  if (!leader.deployed && leader.ready && !LeaderAbilitiesIgnored() ) {
    //Leader side abilities that don't require conditions
    switch (cardId) {
      case "SOR_002": //Iden Versio - Inferno Squad Commander
      case "SOR_003": //Chewbacca - Walking Carpet
      case "SOR_004": //Chirrut Îmwe - One With The Force
      case "SOR_005": //Luke Skywalker - Faithful Friend
      case "SOR_007": //Grand Moff Tarkin - Ruthless Strategist
      case "SOR_009": //Leia Organa - Alliance General
      case "SOR_010": //Darth Vader - Dark Lord of the Sith
      case "SOR_011": //Grand Inquisitor - Hunting the Jedi
      case "ASH_004": //Grand Admiral Thrawn - Victory is Mine
      case "IC27_004": //Mace Windu - Here With Backup
      case "IC27_005": //Darth Maul - Mechanism of Menace
      case "SOR_012": //IG-88 - Ruthless Bounty Hunter
      case "SOR_013": //Cassian Andor - Dedicated to the Rebellion
      case "SOR_014": //Sabine Wren - Galvanized Revolutionary
      case "SOR_016": //Grand Admiral Thrawn - Patient and Insightful
      case "SOR_018": //Jyn Erso - Resisting Oppression
      case "SHD_002": //Qi'Ra - I Alone Survived
      case "SHD_003": //Finn - This is a Rescue
      case "SHD_004": //Rey - More Than a Scavenger
      case "IC27_002": //Rey - In Balance
      case "SHD_006": //Jabba the Hutt - His High Exaltedness
      case "SHD_007": //Moff Gideon - Formidable Commander
      case "SHD_009": //Hunter - Outcast Sergeant
      case "SHD_010": //Bossk - Hunting His Prey
      case "SEC_001": //Chancellor Palpatine - How Liberty Dies: Action [1 resource, Exhaust]: search the top 5 for a Plot card and draw it
      case "SEC_014": //Sly Moore - Cipher in the Dark: Action [1 resource, Exhaust]: with 4+ exhausted units in play, create a Spy (soft-passes otherwise)
      case "LOF_006": //Supreme Leader Snoke - In the Seat of Power: Action [1 resource, Exhaust]: XP to the most powerful friendly Villainy unit
      case "LOF_001": //Kylo Ren - We're Not Done Yet: Action [Exhaust]: discard a card; an upgrade → draw
      case "LOF_010": //Third Sister - Seething With Ambition: Action [Exhaust]: play a unit; it gains Hidden this phase
      case "TWI_003": //Obi-Wan Kenobi - Patient Mentor: Action [Exhaust]: heal 1 damage from a unit
      case "TWI_009": //Maul - A Rival in Darkness: Action [Exhaust]: attack with a unit; it gains Overwhelm
      case "JTL_016": //Admiral Ackbar - It's A Trap!: Action [1 resource, Exhaust]: exhaust a non-leader unit → its controller creates an X-Wing
      case "JTL_007": //Admiral Holdo - We're Not Alone: Action [1 resource, Exhaust]: +2/+2 to a Resistance unit (soft-passes with none)
      case "LOF_011": //Kit Fisto - Focused Jedi Master: Action [1 resource, Exhaust]: if you attacked with a Jedi unit this phase, deal 2 damage to a unit. (Soft-passes if the condition isn't met.)
      case "SEC_015": //C-3PO - Human-Cyborg Relations: Action [1 resource, Exhaust]: if you control an exhausted unit, exhaust a unit. (Soft-passes if the condition isn't met.)
      case "HMW_016": //Maul - Old Master: Action [Exhaust]: play a unit from hand at -1, then defeat it. (Always usable; nothing playable = just the exhaust.)
      case "HMW_008": //General Grievous - Separatist Warlord: Action [Exhaust]: play 2 units from hand. (Always usable; nothing playable = just the exhaust.)
      case "HMW_005": //Jar Jar Binks - Bombad General: Action [1 resource, Exhaust]: if you gave a token upgrade this phase, 1 damage to a unit + heal 1 from a base. (Soft-passes if the condition isn't met.)
      case "SHD_012": //Bo-Katan Kryze - Princess in Exile
      case "SHD_013": //Han Solo - Worth the Risk
      case "SHD_016": //Fennec Shand - Honoring the Deal
        abilities.push(cardId);
        break;
      // These four carry an Action on BOTH sides. The entries in the playId branch below serve the
      // deployed side; the front side needs its own gate because its costs differ (it also
      // exhausts, and Dryden must discard a 6+ card rather than any card).
      case "HMW_018": // The Warrior — Action [1 resource, Exhaust]: play a unit with 3 or less
                      // POWER from your hand and give it Ambush. Power, not cost, is the limit —
                      // the first card in this family to read that way.
        if (GetResources(player, true).length > 0 && PlayerHasUnitsInHand(player, { maxPower: 3 })) {
          abilities.push(cardId);
        }
        break;
      case "HMW_002": // Maz Kanata — Action [Exhaust]: play a Fringe or Underworld unit from your
                      // hand at 1 less and give it a Weakness token. Needs such a unit she can
                      // actually pay for at the discount.
        if (MazKanataPlayableHandIndices(player).length > 0) abilities.push(cardId);
        break;
      case "HMW_006": // Omega — Action [1 resource, Exhaust]: attack with a Heroism unit; it gains
                      // Grit for this attack. The resource is the only cost to check: a Heroism
                      // unit able to attack is a target, and an Action with a cost is still usable
                      // when its effect would do nothing (it soft-passes on resolution).
        if (GetResources(player, true).length > 0) abilities.push(cardId);
        break;
      case "HMW_012": // Poggle the Lesser — Action [1 resource, Exhaust]: ready a friendly Creature
                      // unit and deal 1 damage to it. Only the resource gates it; with no Creature
                      // the Action still pays, exhausts and soft-passes.
        if (GetResources(player, true).length > 0) abilities.push(cardId);
        break;
      case "HMW_015": // Bossk — Action [Exhaust]: heal 1 damage from a damaged enemy unit and give
                      // a Weakness token to it. The Exhaust is the only cost; with no damaged
                      // enemy the Action is still usable and soft-passes.
        abilities.push(cardId);
        break;
      case "LAW_003": // Agent Kallus — Action [1 resource, Exhaust]: play a card ignoring aspect penalties.
        if (GetResources(player, true).length > 0 && GetHand(player).length > 0) abilities.push(cardId);
        break;
      case "SEC_007": // Dryden Vos — Action [Exhaust, discard a card costing 6+]: the discard is a cost.
        if (GetHand(player).some(c => (CardCost(c.cardId) ?? 0) >= 6)) abilities.push(cardId);
        break;
      case "LOF_013": // Barriss Offee — Action [Exhaust, use the Force]: play an event for 1 less.
        if (HasTheForce(player) && GetHand(player).some(c => CardType(c.cardId) === "Event")) abilities.push(cardId);
        break;
      case "LOF_018": // Anakin Skywalker — Action [Exhaust, use the Force]: play a Villainy non-unit.
        if (HasTheForce(player)
            && GetHand(player).some(c => CardType(c.cardId) !== "Unit" && CardAspects(c.cardId).includes("Villainy"))) {
          abilities.push(cardId);
        }
        break;
      // SHD_011 / IC27_003 Kylo Ren and LAW_011 Darth Vader (Unstoppable) all cost "[Exhaust,
      // discard a card from your hand]". The discard is part of the cost, so none is available on
      // an empty hand.
      case "SHD_011":
      case "IC27_003":
      case "LAW_011":
        if (GetHand(player).length > 0) abilities.push(cardId);
        break;
      case "TWI_005": // Count Dooku — needs Separatist card in hand
        if (GetHand(player).some(c => TraitContains(c.cardId, "Separatist", player))) abilities.push(cardId);
        break;
      case "SEC_011": { // Governor Pryce — Action [1 resource, Exhaust]: Ready a token unit.
                        // Needs an exhausted TOKEN unit to be worth anything, plus the resource.
        const tokens011 = GetUnitsForPlayer(player).filter(u => Unit.FromInterface(u).IsTokenUnit() && !u.ready);
        if (tokens011.length > 0 && GetResources(player, true).length > 0) abilities.push(cardId);
        break;
      }
      case "TWI_015": { // General Grievous — Action [Exhaust]: give a Droid unit Sentinel for the
                        // phase. "A Droid unit" is unqualified, so an enemy Droid counts as a
                        // legal target and keeps the Action available.
        if (AllUnits().some(u => TraitContains(u.cardId, "Droid", u.controller, u.playId))) {
          abilities.push(cardId);
        }
        break;
      }
      case "HMW_010": // Tarfful — Action [2 resources, Exhaust, discard a card from your hand]:
                      // create a Beast token. The discard is part of the COST, so an empty hand
                      // makes the Action unusable however many resources are held.
        if (GetHand(player).length > 0 && GetResources(player, true).length >= 2) abilities.push(cardId);
        break;
      case "HMW_003": { // Doctor Hemlock — Action [1 resource, Exhaust]: give a Weakness token to a
                        // unit WITHOUT one. A board where every unit already has one leaves no
                        // legal target, so the Action is not offered.
        const eligible003 = UnitsWithoutWeaknessToken(AllUnits());
        if (eligible003.length > 0 && GetResources(player, true).length > 0) abilities.push(cardId);
        break;
      }
      case "HMW_009": { // Chewbacca — Action [2 resources, Exhaust]: attack with a unit, even if
                        // exhausted. Exhausted units are eligible, so this deliberately does NOT
                        // use the readyOnly filter every other attack-with ability uses.
        const attackers009 = GetUnitsForPlayer(player).filter(u => CanUnitAttack(u));
        if (attackers009.length > 0 && GetResources(player, true).length >= 2) abilities.push(cardId);
        break;
      }
      case "ASH_008": { // Moff Gideon — Action [Exhaust]: "If a friendly Imperial unit was defeated
                      // this phase, play a unit from your hand. It costs 1 resource less."
                      // The "if" is a CONDITION, not a cost, so it does not gate availability —
                      // the Action is offered and simply does nothing when it is unmet. Having a
                      // unit in hand IS a targeting requirement, so that much is checked.
      if (GetHand(player).some(c => CardType(c.cardId) === "Unit")) abilities.push(cardId);
      break;
    }
    // ASH_006 Sabine Wren — an opponent gives 2 Advantage tokens to a unit THEY control. With no
    // enemy unit the Action does nothing, but "if they do" is a condition, not a cost, so it stays
    // offered. ASH_007 Grand Admiral Sloane just picks an arena and grants keywords.
    case "ASH_006":
    case "ASH_007":
      abilities.push(cardId);
      break;
    case "ASH_003": // Baylan Skoll — Action [1 resource, Exhaust]. The resource is a cost; having a unit
                    // alone in its arena is a condition, so it doesn't gate availability.
      if (GetResources(player, true).length >= 1) abilities.push(cardId);
      break;
    case "ASH_012": { // Vane — Action [Exhaust, defeat a friendly upgrade]. Defeating the upgrade IS a
                      // cost, so with none to defeat the Action can't be used.
      const game012 = GetGame();
      if (game012 && UpgradesYouControl(game012.currentGameState, player).length > 0) abilities.push(cardId);
      break;
    }
    case "ASH_010": // Bo-Katan Kryze — Action [2 resources, Exhaust]. The RESOURCES are a cost, so
                    // they gate availability; controlling a unit in each arena is a condition and
                    // does not.
      if (GetResources(player, true).length >= 2) abilities.push(cardId);
      break;
    // ASH_011 Cad Bane deals 1 to a unit with 2+ remaining HP; ASH_015 Emperor Palpatine buffs an
    // exhausted friendly unit. For both, the target requirement is a CONDITION rather than a cost,
    // so the Action stays available — and still exhausts — on a board with no legal target.
    case "ASH_011":
    case "ASH_015":
      abilities.push(cardId);
      break;
    case "ASH_123": { // Lang — Action [Exhaust]: "This unit deals damage equal to his power to a
                      // ground unit." Needs a ground unit to aim at; his power may be 0, which is
                      // still a legal (if pointless) use, so power is not a condition.
      if (AllGroundUnits().length > 0) abilities.push(cardId);
      break;
    }
      case "HMW_017": { // Osha — Action [Exhaust]: play a Villainy unit from your RESOURCES.
                        // Gated on a legal target only. The "if a friendly Heroism unit was
                        // defeated this phase" half is a CONDITION, not a cost, so an unmet one
                        // soft-passes (the leader still exhausts) rather than hiding the ability.
        if (OshaResourceVillainyUnits(player).length > 0) abilities.push(cardId);
        break;
      }
    case "ASH_001": { // The Armorer — Action [Exhaust]: play an upgrade from your RESOURCES onto a
                        // unit that entered play this phase. Offered only when both halves exist:
                        // an upgrade in the row, and something legal to attach it to.
        if (ArmorerResourceUpgrades(player).length > 0
            && ArmorerAttachTargets(player).length > 0) {
          abilities.push(cardId);
        }
        break;
      }
      case "HMW_001": { // Asajj Ventress — Action [Exhaust]: attack with a unit, swapping its
                        // Raid and Restore for that attack. No "even if exhausted" clause, so
                        // unlike Chewbacca this DOES use the ready-only filter.
        if (GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u)).length > 0) {
          abilities.push(cardId);
        }
        break;
      }
      case "TWI_010": { // Pre Vizsla — Action [1 resource, Exhaust]: damage a unit equal to the
                        // cards you've drawn this phase. "A unit" is unqualified, so any unit in
                        // play is a legal target. The draw count is NOT a condition — with nothing
                        // drawn the Action is still offered and simply deals 0.
        if (AllUnits().length > 0 && GetResources(player, true).length > 0) abilities.push(cardId);
        break;
      }
      case "TWI_013": { // Mace Windu — Action [1 resource, Exhaust]: damage a DAMAGED enemy unit.
                        // No damaged enemy = no legal target, so the Action is unavailable.
        const enemy013 = GetUnitsForPlayer(player === 1 ? 2 : 1).filter(u => u.damage > 0);
        if (enemy013.length > 0 && GetResources(player, true).length > 0) abilities.push(cardId);
        break;
      }
      case "TWI_017": // Chancellor Palpatine // Darth Sidious — both faces carry an Action [Exhaust].
                      // Always offered: the "if" clause is checked on resolution, not availability
                      // (the Exhaust is the only cost), so an unmet condition soft-passes.
        abilities.push(cardId);
        break;
      case "LAW_002": // Tobias Beckett — Action [Exhaust]: give a friendly unit to an opponent for
                      // a Credit. Needs a friendly unit to give away.
        if (GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "LAW_008": // Director Krennic — Action [Exhaust, defeat a friendly unit]: Create a Credit token (needs a friendly unit to defeat).
        if (GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "LAW_015": // Jabba the Hutt — Action [1 resource, Exhaust, return a friendly Underworld
                      // unit to its owner's hand]: Create a Credit token. Both halves of the cost
                      // gate availability. The resource is charged in the resolution rather than by
                      // ActionAbilityCost, because his DEPLOYED Action shares this card id and is free.
        if (GetResources(player, true).length > 0
            && GetUnitsForPlayer(player).some(u => TraitContains(u.cardId, "Underworld", player, u.playId))) {
          abilities.push(cardId);
        }
        break;
      case "LAW_013": // Chewbacca — Action [1 resource, Exhaust, defeat a friendly resource]: 2 damage to a unit + Credit token.
        // Needs a resource to defeat on top of the 1 paid (the paid one may itself be defeated).
        if (GetResources(player).length > 0) abilities.push(cardId);
        break;
      case "SOR_017": // Han Solo (Audacious Smuggler) — Action [Exhaust]: put a card from your hand
                      // into play as a ready resource. Needs a card in hand to put there.
        if (GetHand(player).length > 0) abilities.push(cardId);
        break;
      case "SHD_017": // Lando Calrissian — Action [Exhaust]: play a card using Smuggle for 2 less,
                      // then defeat a resource you own. Needs a resource that can be Smuggled.
        if (PlayerHasCardsToSmuggle(player)) abilities.push(cardId);
        break;
      case "LOF_004": { // Kanan Jarrus — Action [1 resource, Exhaust]: give a Shield token to a
                        // Creature or Spectre unit (either side). Needs such a unit to target.
        const shieldable004 = [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)]
          .filter(u => TraitContains(u.cardId, "Creature", u.controller, u.playId)
                    || TraitContains(u.cardId, "Spectre", u.controller, u.playId));
        if (shieldable004.length > 0) abilities.push(cardId);
        break;
      }
      case "LOF_007": // Avar Kriss — Action [Exhaust]: The Force is with you (create your Force token).
        abilities.push(cardId);
        break;
      case "LOF_005": { // Morgan Elsbeth — Action [Exhaust]: Choose a friendly unit that attacked this
                        // phase; play a hand unit that shares a keyword with it at -1.
        const attacked005 = AttackedThisPhasePlayIds({ player });
        const handUnits005 = GetHand(player).filter(c => CardType(c.cardId) === "Unit");
        const canShare005 = attacked005.some(pid => {
          const u = AllUnits().find(x => x.playId === pid);
          return u && handUnits005.some(h => SharesKeyword(h.cardId, u.cardId, {}, { player, playId: pid }));
        });
        if (canShare005) abilities.push(cardId);
        break;
      }
      case "TWI_007": // Captain Rex — Action [2 resources, Exhaust]: create a Clone Trooper if a friendly unit attacked.
        abilities.push(cardId);
        break;
      case "JTL_006": // Darth Vader (Victor Squadron Leader) — Action [Exhaust]: if you attacked
                      // with a non-token Vehicle this phase, create a TIE Fighter (soft-pass
                      // condition, checked at resolution like the other "if you attacked" leaders).
        abilities.push(cardId);
        break;
      case "TWI_004": // Yoda — Action [Exhaust]: draw + top/bottom, if a unit left play this phase.
      case "IC27_008": // Princess Leia — Action [1 resource, Exhaust]: draw + top/bottom, unconditional.
        abilities.push(cardId);
        break;
      case "ASH_002": // Fennec Shand — Action [1 resource, Exhaust, exhaust a friendly unit]: the friendly unit is
                      // part of the cost, so a ready one gates availability.
        if (GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
      case "IC27_001": // Darth Vader — Action [1 resource, Exhaust, defeat a friendly unit]: the
                       // friendly unit is part of the cost, so it gates availability.
        if (GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "IC27_007": // Asajj Ventress — Action [Exhaust]: Attack with a unit (needs a ready unit).
        if (GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
      case "LAW_004": // Aurra Sing — Action [Exhaust]: defeat a non-leader unit with 1 or less
                      // remaining HP. A targeting restriction, not a cost: no target is a soft pass.
      case "LAW_006": // Vel Sartha — Action [Exhaust]: Experience token + opponent's Credit, unconditional.
        abilities.push(cardId);
        break;
      case "SEC_003": // Lama Su — Action [Exhaust]: needs an upgrade in hand and a non-Vehicle friendly unit.
        if (GetHand(player).some(c => CardType(c.cardId) === "Upgrade")
          && GetUnitsForPlayer(player).some(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId))) {
          abilities.push(cardId);
        }
        break;
      case "LAW_016": // The Client — Action [Exhaust]. (Soft-passes if no token was created.)
        abilities.push(cardId);
        break;
      case "LAW_018": // Lando Calrissian — Action [1 resource, Exhaust].
        abilities.push(cardId);
        break;
      case "LAW_005": // Jyn Erso — Action [1 resource, Exhaust]: the Rebel-defeated condition soft-passes.
        abilities.push(cardId);
        break;
      case "LAW_001": // Saw Gerrera — Action [Exhaust]: Attack with a unit (needs a ready one).
        if (GetUnitsForPlayer(player).some(u => u.ready && CanUnitAttack(u))) abilities.push(cardId);
        break;
      case "TS26_02": // Anakin Skywalker — Action [Exhaust]: "If 2 or more friendly units entered play
      case "TS26_04": // Padmé Amidala      this phase…" — a soft-pass condition, not a cost.
        abilities.push(cardId);
        break;
      case "TS26_07": // Asajj Ventress — Action [Exhaust]: Attack with a token unit (needs a ready one).
        if (GetUnitsForPlayer(player).some(u => u.ready && Unit.FromInterface(u).IsTokenUnit())) abilities.push(cardId);
        break;
      case "TS26_06": // Rex — Action [Exhaust, ready an exhausted enemy unit]: the enemy unit is a cost.
        if (GetUnitsForPlayer(player === 1 ? 2 : 1).some(u => !u.ready)) abilities.push(cardId);
        break;
      case "TS26_03": // Maul — Action [Exhaust]: "Choose a unit. If…" — a soft pass with nothing eligible.
      case "TS26_01": // Count Dooku — Action [Exhaust]: heal + Battle Droid for both players, unconditional.
        abilities.push(cardId);
        break;
      case "SEC_008": // Bail Organa — Action [1 resource, Exhaust]: the defeat condition soft-passes.
      case "SEC_018": // DJ — Action [Exhaust]: "Choose a friendly unit. If you do…" — a soft pass.
        abilities.push(cardId);
        break;
      case "SEC_002": // Jabba the Hutt — Action [1 resource, Exhaust]: "a friendly damaged unit" is a
                      // target, not a cost — no such unit is a soft pass.
        abilities.push(cardId);
        break;
      case "LAW_017": { // Han Solo — Action [Exhaust, defeat a friendly token]: the token is a cost.
        const gs017 = GetGame()!.currentGameState;
        if (FriendlyTokenCardIds(gs017, player).length > 0 || (GetPlayer(gs017, player).supplemental.creditTokens ?? 0) > 0) {
          abilities.push(cardId);
        }
        break;
      }
      case "LAW_012": // Sebulba — Action [Exhaust, discard a card from your deck]: the deck discard
                      // is a cost, so an empty deck gates it.
        if (GetPlayer(GetGame()!.currentGameState, player).deck.length > 0) abilities.push(cardId);
        break;
      case "TWI_002": // Nute Gunray — Action [Exhaust]: create a Battle Droid if 2+ units defeated this phase (soft-pass condition, not a cost gate).
      case "TWI_006": // Wat Tambor — Action [Exhaust]: if a friendly unit was defeated this phase, give a unit +2/+2 (soft-pass condition).
        abilities.push(cardId);
        break;
      case "JTL_012": // Luke Skywalker — Action [Exhaust]: 1 damage to a unit, if a Fighter attacked this phase.
      case "JTL_010": // Captain Phasma — Action [Exhaust]: 1 damage to a base, if you played a First Order card this phase (soft-pass condition).
      case "LOF_012": // Rey — Action [Exhaust]: 1 damage to a unit, if you played a non-unit Force card this phase (soft-pass condition).
      case "IBH_053": // Darth Vader — Action [1 resource, Exhaust]: Deal 1 damage to a base.
        abilities.push(cardId);
        break;
      case "IBH_001": // Leia Organa — Action [1 resource, Exhaust]: Heal 1 from a friendly unit.
        if (GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "JTL_004": // Rose Tico — Action [Exhaust]: Heal 2 from a Vehicle unit that attacked this phase.
        if (AttackedThisPhasePlayIds({ trait: "Vehicle" }).length > 0) abilities.push(cardId);
        break;
      case "JTL_005": // Admiral Piett — Action [Exhaust]: Play a Capital Ship unit from hand at -1.
        if (PlayerHasUnitsInHand(player, { trait: "Capital Ship" })) abilities.push(cardId);
        break;
      case "JTL_008": // Wedge Antilles — Action [Exhaust]: Play a card from hand using Piloting at -1.
        if (GetHand(player).some(c => PilotingCost(c.cardId) >= 0)) abilities.push(cardId);
        break;
      case "JTL_014": // Admiral Trench — Action [Exhaust]: Discard a card that costs 3+ from hand, then draw.
        if (GetHand(player).some(c => (CardCost(c.cardId) ?? 0) >= 3)) abilities.push(cardId);
        break;
      case "JTL_018": // Kazuda Xiono — Action [Exhaust]: a friendly unit loses all abilities this round (needs a unit to target).
        if (GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "LOF_003": // Ahsoka Tano — Action [Exhaust, use the Force]: Give a friendly unit Sentinel (needs the Force + a friendly unit).
        if (HasTheForce(player) && GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "LOF_009": // Darth Maul — Action [Exhaust, use the Force]: 1 damage to a unit + 1 to a different unit (needs the Force + a unit).
        if (HasTheForce(player) && AllUnits().length > 0) abilities.push(cardId);
        break;
      case "LOF_014": // Grand Inquisitor — Action [Exhaust, use the Force]: Attack with a friendly unit (needs the Force + a ready unit).
        if (HasTheForce(player) && GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
      case "LOF_015": // Cal Kestis — Action [Exhaust, use the Force]: opponent exhausts a ready unit (needs the Force + an enemy ready unit).
        if (HasTheForce(player) && GetUnitsForPlayer(player === 1 ? 2 : 1).some(u => u.ready)) abilities.push(cardId);
        break;
      case "LOF_016": // Qui-Gon Jinn — Action [Exhaust, use the Force]: return a friendly non-leader unit (needs the Force + a friendly non-leader unit).
        if (HasTheForce(player) && GetUnitsForPlayer(player).some(u => !IsLeaderUnit(u))) abilities.push(cardId);
        break;
      case "SEC_005": // Satine Kryze — Action [Exhaust]: Heal up to 2 from a unit, then deal that
                      // much to your own base. Needs a unit somewhere to heal.
        if (AllUnits().length > 0) abilities.push(cardId);
        break;
      case "SEC_004": // Leia Organa (SEC) — Action [1 resource, Exhaust]: disclose, then give an XP token.
        if (CanDiscloseAnyOf(player, SEC_004_ASPECTS)) abilities.push(cardId);
        break;
      case "LAW_010": // Leia Organa (LAW) — Action [2 resources, Exhaust]: give a unit +1/+1 per different aspect.
        if (GetUnitsForPlayer(1).concat(GetUnitsForPlayer(2)).length > 0) abilities.push(cardId);
        break;
      case "ASH_009": // Ahsoka Tano — Action [Exhaust]: Choose a unit with less power than a friendly
                      // unit. It gets +2/+0 for this phase.
        if (WeakerThanAFriendlyUnitPlayIds(player).length > 0) {
          abilities.push(cardId);
        }
        break;
      case "LOF_002": // Mother Talzin — Action [Exhaust, use the Force]: Give a unit -1/-1 this phase.
        if (HasTheForce(player) && GetUnitsForPlayer(1).concat(GetUnitsForPlayer(2)).length > 0) {
          abilities.push(cardId);
        }
        break;
      case "JTL_013": { // Poe Dameron — Action [1 resource, Exhaust]: Flip this leader and attach him
                        // as an upgrade to a friendly Vehicle unit WITHOUT a Pilot on it.
        const game013 = GetGame();
        if (game013 && PilotlessVehiclePlayIds(game013.currentGameState, player).length > 0) {
          abilities.push(cardId);
        }
        break;
      }
      //needs conditions met
      case "SOR_006": //Emperor Palpatine - Galactic Ruler
        if (GetUnitsForPlayer(player).length > 0) abilities.push(cardId);
        break;
      case "TWI_012": // Anakin Skywalker — Action: Attack with a unit (needs a ready unit)
      case "TWI_014": // Asajj Ventress — Action: Attack with a unit; +1/+0 if an event was played (needs a ready unit)
        if (GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
      case "TWI_011": // Ahsoka Tano — Coordinate: gains the Action only while controlling 3+ units.
        if (IsCoordinateActive(player) && GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
      case "LOF_008": // Obi-Wan Kenobi (Courage Makes Heroes) — Action [Exhaust, use the Force]: needs a Force token
        if (HasTheForce(player)) abilities.push(cardId);
        break;
      case "SEC_006": // Colonel Yularen — Action [Exhaust]: Attack with a unit, then optionally a cheaper one (needs a ready unit)
        if (GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
        if (GetHand(player).length > 0) abilities.push(cardId);
        break;
      default: break;
     }
  }

  // TWI_047 Satine Kryze — "Each unit gains: Action [Exhaust]: discard cards from an opponent's deck…"
  if (playId && SatineInPlay() && GetUnitsForPlayer(player).some(u => u.playId === playId)) {
    switch (SATINE) {
      case "TWI_047": abilities.push(SATINE); break;
    }
  }

  // LAW_156 / TS26_15 are used on a unit the player doesn't control: nothing else of that unit's is theirs.
  // Any player with a Credit to defeat may use Hunter For Hire; only C-3P0's controller's opponents may use him.
  const borrowed = !!playId && !GetUnitInPlay(playId, player);
  const me = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
  switch (cardId) {
    case "LAW_156":
      if ((me.supplemental.creditTokens ?? 0) > 0) abilities.push(cardId);
      break;
    case "TS26_15":
      if (borrowed) abilities.push(cardId);
      break;
    default: break;
  }
  if (borrowed && (cardId === "LAW_156" || cardId === "TS26_15")) return abilities;

  if (playId) {
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in ActionAbilities");
    if(unit.LostAbilities()) return abilities;

    switch (cardId) {
      case "SEC_216": // Regulations Bureaucrat — Action [Exhaust]: exhaust a resource (any player's; needs a ready one).
        if ([game.currentGameState.player1, game.currentGameState.player2].some(p => p.resources.some(r => r.ready))) abilities.push(cardId);
        break;
      case "LAW_235": // Lady Proxima — Action [Exhaust]: create a Credit token.
      case "LOF_243": // Caretaker Matron — Action [Exhaust]: draw if a Force card was played (soft pass).
        abilities.push(cardId);
        break;
      case "LOF_178": // Adept of Anger — Action [Exhaust, use the Force]: exhaust a unit.
        if (HasTheForce(player)) abilities.push(cardId);
        break;
      case "SEC_093": // C-3PO — Action [Exhaust, return this unit to hand]: +2/+2.
        if (AllUnits().length > 1) abilities.push(cardId);
        break;
      case "LOF_098": { // Leia Organa — gained only while she is in the space arena.
        const gs = GetGame()?.currentGameState;
        if (gs && HasTheForce(player) && UnitArenaOf(gs, playId) === "Space") abilities.push(cardId);
        break;
      }
      case "ASH_002": //Fennec Shand (deployed) - Action [1 resource, exhaust a friendly unit]: play a unit; it enters ready
        if (GetUnitsForPlayer(player).some(u => u.ready)) abilities.push(cardId);
        break;
      case "JTL_134": //General Hux - No Terms, No Surrender: Action [Exhaust]: draw if you played a First Order card this phase
      case "SOR_184": //Fett's Firespray - Action [2 resources]: exhaust a non-unique unit
      case "IC27_139": // reprint of SOR_177
      case "SOR_177": //Bib Fortuna - Jabba's Majordomo: Action [Exhaust]: play an event for 1 less
      case "SHD_031": //The Client - Dictated by Discretion: Action [Exhaust]: a unit gains "Bounty — heal 5 from a base"
      case "SHD_006": //Jabba the Hutt - His High Exaltedness
        abilities.push(cardId);
        break;
      case "LAW_015": //Jabba the Hutt (Crime Boss, deployed) — Action: Play an Underworld unit from hand.
        if (PlayerHasUnitsInHand(player, { trait: "Underworld" })) abilities.push(cardId);
        break;
      case "SHD_013": //Han Solo - Worth the Risk
        if (PlayerHasUnitsInHand(player)) {
          abilities.push(cardId);
        }
        break;
      case "SHD_016": //Fennec Shand - Honoring the Deal
        if (PlayerHasUnitsInHand(player, { maxCost: 4 })) {
          abilities.push(cardId);
        }
        break;
      case "LAW_084": // Krrsantan (Hit and Run) — Action [discard 2 cards from your hand]: the discard is a cost, so
                      // with fewer than 2 cards in hand the Action can't be used.
        if (GetHand(player).length >= 2) abilities.push(cardId);
        break;
      case "HMW_009": { // Chewbacca (deployed) — plain "Action:", free, once each round.
        const attackers009 = GetUnitsForPlayer(player).filter(u => CanUnitAttack(u));
        const used009 = game.currentGameState.currentEffects.some(
          e => e.cardId === "HMW_009_usedThisRound" && e.affectedPlayer === player,
        );
        if (attackers009.length > 0 && !used009) abilities.push(cardId);
        break;
      }
      case "HMW_017": { // Osha (deployed) — plain "Action:", no cost at all, and no Heroism
                        // condition on this side: just a legal Villainy unit in the resource row.
        if (OshaResourceVillainyUnits(player).length > 0) abilities.push(cardId);
        break;
      }
      case "HMW_002": // Maz Kanata (deployed) — plain "Action:", no exhaust and no limit; the same
                      // Fringe/Underworld gate as her leader side.
        if (MazKanataPlayableHandIndices(player).length > 0) abilities.push(cardId);
        break;
      case "HMW_001": { // Asajj Ventress (deployed) — plain "Action:", no exhaust, no limit.
        if (GetUnitsForPlayer(player, true).filter(u => CanUnitAttack(u)).length > 0) {
          abilities.push(cardId);
        }
        break;
      }
      case "SHD_017": //Lando Calrissian - With Impeccable Taste (deployed: once each round)
        if (PlayerHasCardsToSmuggle(player) && !LandoUsedThisRound(player)) {
          abilities.push(cardId);
        }
        break;
      case "LOF_013": //Barriss Offee - We Have Become Villains
      case "LOF_018": //Anaking Skywalker - Tempted by the Dark Side
        if (HasTheForce(player)) {
          abilities.push(cardId);
        }
        break;
      case "SEC_007": //Dryden Vos - I Never Ask Twice
        if (GetHand(player).length > 0) {
          abilities.push(cardId);
        }
        break;
      case "LAW_003": //Agent Kallus - Reconsider Your Allegiance
        if (GetResources(player, true).length > 0) {
          abilities.push(cardId);
        }
        break;
      case "SHD_028": { // Doctor Pershing — Action [Exhaust, deal 1 damage to a friendly unit]: Draw a card.
        const friendlyUnits028 = GetUnitsForPlayer(player);
        if (friendlyUnits028.length > 0) {
          abilities.push(cardId);
        }
        break;
      }
      case "LOF_246": // Grogu — Action [Exhaust]: Heal up to 2 from a unit; if healed, deal that to a unit.
        abilities.push(cardId);
        break;
      case "LOF_206": // Babu Frik — Action [Exhaust]: attack with a friendly Droid unit (deals HP as damage).
        if (GetUnitsForPlayer(player, true).some(u => u.playId !== playId && TraitContains(u.cardId, "Droid", player, u.playId))) {
          abilities.push(cardId);
        }
        break;
      case "SOR_093": // Alliance Dispatcher — Action [Exhaust]: Play a unit from hand at -1 cost.
        if (PlayerHasUnitsInHand(player)) abilities.push(cardId);
        break;
      case "SOR_094": { // Bail Organa — Action [Exhaust]: Give an Experience token to another friendly unit.
        const others094 = GetUnitsForPlayer(player).filter(u => u.playId !== playId);
        if (others094.length > 0) abilities.push(cardId);
        break;
      }
      case "SOR_110": // Frontline Shuttle — Action [defeat this unit]: Attack with a unit, even if exhausted.
        abilities.push(cardId);
        break;
      case "SOR_129": // Admiral Ozzel — Action [exhaust]: Play an Imperial unit from hand.
        if (PlayerHasUnitsInHand(player, { trait: "Imperial" })) abilities.push(cardId);
        break;
      case "ASH_109": { // T-6 Shuttle 1974 — Action [Exhaust]: Give another unit +2/+2 for this phase.
        const others109 = AllUnits().filter(u => u.playId !== playId);
        if (others109.length > 0) abilities.push(cardId);
        break;
      }
      case "ASH_142": // Mortar Trooper — Action [Exhaust]: Deal 1 damage to each of up to 3 ground units.
        if (AllGroundUnits().length > 0) abilities.push(cardId);
        break;
      case "LOF_094": // Jedi Consular — Action [Exhaust, use the Force]: Play a unit from your hand
                      // at -2. The Force token is part of the cost, so both it and a unit in hand
                      // are required for the ability to be offered at all.
        if (HasTheForce(player) && PlayerHasUnitsInHand(player)) abilities.push(cardId);
        break;
      case "SHD_080": // Salacious Crumb — Action [Exhaust, return this unit to his owner's hand]:
                      // Deal 1 damage to a ground unit. He is himself a ground unit, so a target
                      // always exists while he is in play.
        if (AllGroundUnits().length > 0) abilities.push(cardId);
        break;
      case "SHD_087": { // Crosshair — TWO Actions, so they get suffixed ability ids:
                        // -1 [2 resources]: +1/+0 this phase.  -2 [Exhaust]: deal his power to an
                        // enemy ground unit (needs one to target).
        abilities.push("SHD_087-1");
        if (AllGroundUnits().some(u => u.controller !== player)) abilities.push("SHD_087-2");
        break;
      }
      // NB: IBH_053 Darth Vader / IBH_001 Leia Organa are leaders whose DEPLOYED side is an On Attack
      // ability (see on-attack.ts + cardLeaderUnitText), NOT a repeat of the front-side Action — so
      // they are deliberately NOT registered here in the deployed-unit action block.
      case "IBH_016": // Ion Cannon — Action [Exhaust]: Deal 3 damage to a space unit.
      case "IBH_027":
        if (AllSpaceUnits().length > 0) abilities.push(cardId);
        break;
      case "IC27_154": // reprint of SHD_196
      case "SHD_196": // Grogu (Irresistible) — Action [exhaust]: Exhaust an enemy unit.
        if (GetUnitsForPlayer(player === 1 ? 2 : 1).length > 0) abilities.push(cardId);
        break;
      case "HMW_170": // Han Solo (My Team's Ready) — Action [Exhaust]: Ready another unit.
                      // "Another unit" is unqualified, so either player's units count; only Han is
                      // excluded. Offered whenever anyone else is in play.
        if ([...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)].some(u => u.playId !== playId)) {
          abilities.push(cardId);
        }
        break;
      case "LOF_134": // Heavy Missile Gunship — Action [Exhaust]: Deal 2 damage to a ground unit.
                      // A space unit reaching into the ground arena, so it needs a ground target.
        if (AllGroundUnits().length > 0) abilities.push(cardId);
        break;
      case "IBH_023": // General Rieekan — Action [Exhaust]: Attack with another Heroism unit (+2/+0).
      case "IBH_036":
        if (GetUnitsForPlayer(player, true).some(u => u.playId !== playId && (CardAspects(u.cardId)?.includes("Heroism") ?? false))) {
          abilities.push(cardId);
        }
        break;
      case "JTL_146": // Massassi Tactical Officer — Action [Exhaust]: Attack with a Fighter unit (+2/+0).
        if (FightersReadyToAttack(player).length > 0) abilities.push(cardId);
        break;
      case "IC27_057": // Director Krennic — Action [Exhaust]: Play a unit that costs 7 or more from
                       // your hand. It costs 2 resources less. Offered only when one is affordable.
        if (KrennicPlayableHandIndices(player).length > 0) abilities.push(cardId);
        break;
      case "IC27_060": // Jabba the Hutt — Action [Exhaust]: Choose an enemy unit… The [Exhaust] cost
                       // changes the game on its own, so it is usable with no enemy unit to choose.
        abilities.push(cardId);
        break;
      case "IC27_107": // Aurra Sing (Getting Even) — Action [Exhaust]: Deal 4 damage to a unit. She
                       // is a unit herself, so a target always exists while she is in play.
        abilities.push(cardId);
        break;
      case "IC27_120": // Rey (Embracing Destiny) — Action [1 resource, discard a card from your hand]:
                       // Attack with a unit. The discard is a cost, so an empty hand can't pay it.
        if (GetHand(player).length > 0) abilities.push(cardId);
        break;
      case "ASH_217": // Mayor's Majordomo — Action [Exhaust, discard a card]: Exhaust a unit.
        if (GetHand(player).length > 0) abilities.push(cardId);
        break;
      case "TWI_082": // MagnaGuard Wing Leader — once each round, attack with 2 Droid units.
        if (!GetGame()?.currentGameState.currentEffects.some(e => e.cardId === "TWI_082_usedThisRound" && e.targetPlayId === playId)
            && GetUnitsForPlayer(player).some(u => u.ready && TraitContains(u.cardId, "Droid", player, u.playId))) abilities.push(cardId);
        break;
      case "LAW_094": // Hondo Ohnaka — play the top card of your deck, once each round.
        if (!GetGame()?.currentGameState.currentEffects.some(e => e.cardId === "LAW_094_usedThisRound" && e.targetPlayId === playId)) abilities.push(cardId);
        break;
      case "ASH_245": // Eye of Sion — Action [Exhaust]: search and play. Exhausting is change enough to offer it.
        abilities.push(cardId);
        break;
      case "ASH_119": // Greef Karga — Action [1 resource, Exhaust]. (Soft-passes if your base wasn't attacked.)
        abilities.push(cardId);
        break;
      case "ASH_118": // 8D8 — Action [Exhaust]: deal 1 damage to another friendly unit.
        if (GetUnitsForPlayer(player).some(u => u.playId !== playId)) abilities.push(cardId);
        break;
      case "IC27_070": // C-3PO (Impulse Buy) — Action [Exhaust]: Give an Experience token to another
                       // unit, either side.
        if (AllUnits().some(u => u.playId !== playId)) abilities.push(cardId);
        break;
      case "IBH_062": // Imperial Deck Officer — Action [Exhaust]: Heal 2 damage from a Villainy unit.
      case "IBH_100":
        if (AllUnits().some(u => CardAspects(u.cardId)?.includes("Villainy") ?? false)) {
          abilities.push(cardId);
        }
        break;
      default: break;
    }
  }

  if (playId) {
    // Actions the unit's own upgrades grant it ("Attached unit gains: …").
    for (const granted of UpgradeGrantedUnitActions(player, playId)) abilities.push(granted);
  }

  return abilities;
}

/**
 * IC27_057 Director Krennic — hand indices of the units costing 7 or more (printed) that `player`
 * can afford at 2 less. The offer and the play-from-hand prompt both read this.
 */
export function KrennicPlayableHandIndices(player: PlayerId): number[] {
  const game = GetGame();
  if (!game) return [];
  return PlayableUnitHandIndices(game.currentGameState, player, 2, c => (CardCost(c) ?? 0) >= 7);
}

/**
 * Whether using this Action exhausts the unit. Almost every Action reads "[Exhaust]", but a few
 * do not and are limited some other way — those must stay ready, or the unit silently loses its
 * turn. Keyed by ABILITY id (see the `<cardId>-<n>` suffix convention for multi-Action units).
 */
/**
 * Upgrades whose text reads "Attached unit gains: 'Action […]'" — the Action belongs to the HOST
 * UNIT, so it is enumerated through the unit and dispatched with the host's playId and the
 * upgrade's cardId as the ability id.
 *
 * Distinct from UpgradeHostsOwnAction (HMW_037 Bacta Tank), where the upgrade itself is the actor
 * because its host is a base.
 */
export function UpgradeGrantsHostAction(cardId: string): boolean {
  switch (cardId) {
    case "SHD_155": // Heroic Resolve — Action [2 resources, defeat a Heroic Resolve on this unit]
    case "TWI_120": // Strategic Acumen — Action [Exhaust]
    case "LAW_126": // Adventurer Sniper Rifle — Action [Exhaust]
      return true;
    default:
      return false;
  }
}

/**
 * Ability ids a unit's UPGRADES grant it, filtered to those with something to do right now.
 * Deduplicated: two copies of Heroic Resolve grant one Action, not two.
 */
export function UpgradeGrantedUnitActions(player: PlayerId, playId: string): string[] {
  const game = GetGame();
  if (!game) return [];
  const unit = GetUnitInPlay(playId, player);
  if (!unit || unit.LostAbilities()) return [];

  const ids = new Set<string>();
  for (const upg of unit.upgrades) {
    if (UpgradeBlanked(GetGame()?.currentGameState, upg, unit)) continue;
    if (!UpgradeGrantsHostAction(upg.cardId)) continue;
    switch (upg.cardId) {
      case "SHD_155": // needs the 2 resources; the upgrade defeated is the one granting it
        if (GetResources(player, true).length >= 2) ids.add(upg.cardId);
        break;
      case "TWI_120": // needs a unit in hand to play, and a ready host to exhaust
        if (unit.ready && GetHand(player).some(c => CardType(c.cardId) === "Unit")) ids.add(upg.cardId);
        break;
      case "LAW_126": // a ready host to exhaust
        if (unit.ready) ids.add(upg.cardId);
        break;
      default:
        break;
    }
  }
  return [...ids];
}

/**
 * ASH_001 The Armorer plays an upgrade out of the RESOURCE row — a source no other card uses.
 *
 * A Fortify upgrade is excluded: it attaches to a base, and this ability attaches to a unit.
 */
export function ArmorerResourceUpgrades(player: PlayerId): string[] {
  const game = GetGame();
  if (!game) return [];
  return GetPlayer(game.currentGameState, player).resources
    .filter(r => CardType(r.cardId) === "Upgrade" && !HasFortify(r.cardId))
    .map(r => r.playId);
}

/** HMW_002 Maz Kanata's discount — "It costs 1 resource less." */
export const MAZ_KANATA_DISCOUNT = 1;

/**
 * HMW_002 Maz Kanata — hand indices of the Fringe or Underworld units this player could play right
 * now at 1 less. Both sides of the card share it, as the offer gate and as the prompt's list: an
 * ability with no legal target is not offered.
 */
export function MazKanataPlayableHandIndices(player: PlayerId): number[] {
  const game = GetGame();
  if (!game) return [];
  return PlayableUnitHandIndices(game.currentGameState, player, MAZ_KANATA_DISCOUNT, cardId =>
    TraitContains(cardId, "Fringe", player) || TraitContains(cardId, "Underworld", player));
}

/**
 * HMW_017 Osha — the Villainy UNITS in your resource row you could actually play right now,
 * priced with her Villainy waiver applied.
 *
 * The resource that becomes the unit leaves the row before the cost is charged, so it cannot help
 * pay for itself; after it goes, the ready count is capped by the new total. Both sides of the card
 * share this, and it is also the offer gate — an ability with no legal target is not offered.
 */
export function OshaResourceVillainyUnits(player: PlayerId): string[] {
  const game = GetGame();
  if (!game) return [];
  const gs = game.currentGameState;
  const resources = GetPlayer(gs, player).resources;
  const spendable = spendableFor(gs, player);
  return resources
    .filter(r => CardType(r.cardId) === "Unit" && (CardAspects(r.cardId) ?? []).includes("Villainy"))
    .filter(r => costIgnoringAspectPenalties(gs, player, r.cardId, "Villainy")
      <= Math.min(spendable, resources.length - 1))
    .map(r => r.playId);
}

/**
 * HMW_017 Osha (leader side) — "If a friendly Heroism unit was defeated this phase". Reads the
 * left-play ledger, so it counts a unit the OPPONENT defeated just the same, and a token unit
 * (Clone Trooper is Heroism) as well as a card. Being per-phase is the ledger's own doing.
 */
export function FriendlyHeroismUnitDefeatedThisPhase(player: PlayerId): boolean {
  const game = GetGame();
  if (!game) return false;
  return game.currentGameState.roundState.cardsLeftPlayThisPhase.some(e =>
    e.fromPlayer === player
    && (e.reason === "defeated" || e.reason === "token-defeated")
    && (CardAspects(e.cardId) ?? []).includes("Heroism"));
}

/**
 * Units the leader side may attach to: any unit that ENTERED PLAY THIS PHASE, either player's —
 * the text says "a unit", not "a friendly unit".
 */
export function ArmorerAttachTargets(player: PlayerId): string[] {
  const game = GetGame();
  if (!game) return [];
  const entered = new Set(
    game.currentGameState.roundState.cardsEnteredPlayThisPhase.map(e => e.playId),
  );
  void player;
  return AllUnits().filter(u => entered.has(u.playId)).map(u => u.playId);
}

/**
 * Units the DEPLOYED side may attach to. Its text says "a friendly unit", with no
 * entered-play-this-phase restriction, so the whole of the controller's board is legal —
 * The Armorer herself included, since she is a friendly unit once deployed.
 */
export function ArmorerFriendlyAttachTargets(player: PlayerId): string[] {
  return GetUnitsForPlayer(player).map(u => u.playId);
}

/**
 * Cards whose Action is used while they sit in the DISCARD PILE — a third actor location, after
 * unit/leader and the base-upgrade path (HMW_037). Each such Action is "play this card from your
 * discard pile"; its condition lives in DiscardPlayPermission (card-playability), which the client
 * shares.
 *
 * A discard card is in no arena, so neither ActionAbilities' walk nor GetUnitByPlayId can reach it.
 */
export function DiscardHostsAction(cardId: string): boolean {
  switch (cardId) {
    case "SHD_038": // Brutal Traditions — Action: play this upgrade from your discard
    case "SHD_135": // Kylo's TIE Silencer — Action: play this unit from your discard
      return true;
    default:
      return false;
  }
}

/**
 * Actions hosted by an UPGRADE rather than a unit or leader.
 *
 * Fortify put upgrades on bases, and a base is not a unit — so ActionAbilities (which walks
 * leaders and arenas) can never reach them, and use-ability's GetUnitByPlayId can never resolve
 * one as the actor. These two helpers are that missing path.
 *
 * An upgrade whose text reads "Attached unit gains: 'Action …'" is NOT here: that Action belongs
 * to the host unit and is enumerated through the unit.
 */
export function UpgradeHostsOwnAction(cardId: string): boolean {
  switch (cardId) {
    case "HMW_037": // Bacta Tank — Action [defeat this upgrade]
    case "HMW_095": // Carbonite Chamber — Action [defeat this upgrade]
    case "HMW_172": // Heavy Ion Cannon — Action [discard a card from your hand], once each phase
      return true;
    default:
      return false;
  }
}

/** The once-each-phase marker for HMW_172 Heavy Ion Cannon, keyed by the upgrade's playId. */
export const HEAVY_ION_CANNON_USED = "HMW_172_usedThisPhase";

/**
 * Whether the upgrade's own Action can be used right now. Checked BEFORE its cost is paid —
 * Bacta Tank's cost is defeating itself, and an ability with no legal target must not eat it.
 * `playId` is the upgrade itself, for limits that are tracked per copy.
 */
export function UpgradeActionAvailable(cardId: string, player: PlayerId, playId?: string): boolean {
  const game = GetGame();
  if (!game) return false;
  if (NameBlanked(game.currentGameState, cardId, player)) return false;
  switch (cardId) {
    case "HMW_095": // Carbonite Chamber — needs a non-Vehicle unit; its cost is defeating itself.
      return AllUnits().some(u => !TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
    case "HMW_037": // Bacta Tank — needs a non-Vehicle UNIT card in your discard.
      return BactaTankTargets(player).length > 0;
    case "HMW_172": // Heavy Ion Cannon — the cost needs a card in hand; once each phase per copy.
                    // A board with no unit is fine: the discard is still paid, the damage fizzles.
      return GetHand(player).length > 0
        && !game.currentGameState.currentEffects.some(
          e => e.cardId === HEAVY_ION_CANNON_USED && e.targetPlayId === playId,
        );
    default:
      return false;
  }
}

/** Non-Vehicle unit cards in a player's discard pile — HMW_037's target list. */
export function BactaTankTargets(player: PlayerId): { cardId: string; playId: string }[] {
  const game = GetGame();
  if (!game) return [];
  return GetPlayer(game.currentGameState, player).discard
    // No player/playId args: these cards are in the DISCARD, not in play, and passing a discard
    // playId sends TraitContains looking for a unit that does not exist. Traits are static.
    .filter(c => CardType(c.cardId) === "Unit" && !TraitContains(c.cardId, "Vehicle", player))
    .map(c => ({ cardId: c.cardId, playId: c.playId }));
}

export function ActionAbilityExhausts(abilityId: string): boolean {
  switch (abilityId) {
    case "LAW_094":   // Hondo Ohnaka — plain "Action:", once each round
    case "LAW_156":   // Hunter For Hire — the cost is a Credit, not an exhaust
    case "TWI_082":   // MagnaGuard Wing Leader — plain "Action:", limited once each round
    case "SHD_155":   // Heroic Resolve — "[2 resources, defeat a Heroic Resolve]", no Exhaust
    case "HMW_017":   // Osha (deployed) — plain "Action:"; her leader side exhausts inline
    case "HMW_002":   // Maz Kanata (deployed) — plain "Action:"; leader side exhausts inline
    case "HMW_001":   // Asajj Ventress (deployed) — plain "Action:"; leader side exhausts inline
    case "LOF_098":   // Leia Organa — "Action [use the Force]", no Exhaust
    case "LAW_084":   // Krrsantan (Hit and Run) — "Action [discard 2 cards from your hand]", no Exhaust in the cost
    case "HMW_009":   // Chewbacca (deployed) — plain "Action:", limited once each round
    case "SHD_017":   // Lando Calrissian (deployed) — plain "Action:", limited once each round
    case "SHD_087-1": // Crosshair — "Action [2 resources]", no exhaust in the cost
    case "SOR_184":   // Fett's Firespray — "Action [2 resources]", no exhaust in the cost
    case "ASH_002":   // Fennec Shand (deployed) — "[1 resource, exhaust a friendly unit]"; leader side exhausts inline
    case "IC27_120":  // Rey (Embracing Destiny) — "[1 resource, discard a card]", no exhaust
    case "LAW_015":   // Jabba the Hutt (deployed) — plain "Action:"; the undeployed side's
                      // "[1 resource, Exhaust, …]" is charged on the leader path instead, which
                      // exhausts the leader itself rather than consulting this.
      return false;
    default:
      return true;
  }
}

/**
 * The unit whose Action is being used, given the ability id the client sent. Units with a single
 * Action use their bare cardId; multi-Action units suffix it (`SHD_087-1`). Everything that needs
 * the underlying card reads through this.
 */
export function ActionAbilityCardId(abilityId: string): string {
  const dash = abilityId.indexOf("-");
  return dash === -1 ? abilityId : abilityId.slice(0, dash);
}

export function ActionAbilityCost(cardId: string): number {
  switch (cardId) {
    //Leader abilities
    case "ASH_010"://Bo-Katan Kryze - Action [2 resources, Exhaust]
      return 2;
    case "LAW_010"://Leia Organa - Someone Who Loves You
      return 2;
    case "SEC_004"://Leia Organa - Of A Secret Bloodline
      return 1;
    case "SEC_015"://C-3PO - Human-Cyborg Relations
      return 1;
    case "HMW_005"://Jar Jar Binks - Bombad General
      return 1;
    case "LAW_003"://Agent Kallus - Action [1 resource, Exhaust]
      return 1;
    case "SOR_005"://Luke Skywalker
      return 1;
    case "SOR_007"://Grand Moff Tarkin
      return 1;
    case "SOR_013"://Cassian Andor
      return 1;
    case "SOR_006"://Emperor Palpatine
      return 1;
    case "SEC_008"://Bail Organa - Doing Everything He Can: [1 resource] on the resource Action only
    case "SEC_002"://Jabba the Hutt - Wonderful Human Being: his deployed side has no Action
    case "LAW_005"://Jyn Erso - Time to Fight: her deployed side has no Action
      return 1;
    case "ASH_002"://Fennec Shand - Ready for War: [1 resource] on both sides
    case "IC27_001"://Darth Vader - No One to Stop Us: his deployed side has no Action
    case "IC27_008"://Princess Leia - On a Diplomatic Mission: her deployed side has no Action
      return 1;
    case "LAW_013"://Chewbacca - Hero of Kessel
      return 1;
    case "SOR_010"://Darth Vader
      return 1;
    case "SOR_016"://Grand Admiral Thrawn
      return 1;
    case "SHD_002"://Qi'Ra
      return 1;
    case "SHD_004"://Rey
    case "IC27_002"://Rey - In Balance: her deployed side has no Action
    case "IC27_004"://Mace Windu - Here With Backup: his deployed side has no Action
    case "IC27_005"://Darth Maul - Mechanism of Menace: his deployed side has no Action
      return 1;
    case "HMW_006"://Omega - Close Your Eyes and Focus: Action [1 resource, Exhaust]. Her deployed
                   //side has no Action, so the two sides share no ability cost.
      return 1;
    case "HMW_012"://Poggle the Lesser - Let the Executions Begin: Action [1 resource, Exhaust].
                   //His deployed side has no Action, so the sides share no ability cost.
      return 1;
    case "HMW_018"://The Warrior - Deft Duelist: Action [1 resource, Exhaust]
    case "SHD_016"://Fennec Shand - Honoring the Deal
      return 1;
    case "SHD_009"://Hunter - Outcast Sergeant
      return 1;
    case "HMW_010"://Tarfful — Action [2 resources, …]. Safe here: his deployed side is an On
                   //Attack, not an Action, so the two sides share no ability cost.
      return 2;
    case "TWI_010"://Pre Viszla
      return 1;
    case "SEC_011"://Governor Pryce
      return 1;
    case "TWI_013"://Mace Windu
      return 1;
    case "TWI_007"://Captain Rex
      return 2;
    case "TWI_008"://Padme Amidala
      return 1;
    case "JTL_003"://Lando Calrissian
      return 1;
    case "JTL_016"://Admiral Ackbar - It's a Trap!
      return 1;
    case "JTL_015"://Rio Durant
      return 1;
    case "JTL_007"://Admiral Holdo
      return 1;
    case "JTL_013"://Poe Dameron
      return 1;
    case "JTL_014-D"://Admiral Trench
      return 3;
    case "LOF_004"://Kanan Jarrus Leader
      return 1;
    case "LOF_011"://Kit Fisto Leader
      return 1;
    case "LOF_006"://Supreme Leader Snoke
      return 1;
    case "IBH_053"://Darth Vader - Don't Fail Me Again
      return 1;
    case "ASH_003"://Baylan Skoll - Power Beyond Dream
      return 1;
    case "IBH_001"://Leia Organa - Get To Your Transports!
      return 1;
    case "SEC_001"://Chancellor Palpatine
      return 1;
    case "SEC_014"://Sly Moore
      return 1;
    case "SEC_010"://Dedra Meero
      return 1;
    //unit abilities
    case "SOR_184"://Fett's Firespray
      return 2;
    case "TWI_194"://Ahsoka Tano TWI
      return 2;
    case "SHD_087-1"://Crosshair
      return 2;
    case "LAW_018"://Lando Calrissian
      return 1;
    case "ASH_119"://Greef Karga
      return 1;
    case "IC27_120"://Rey (Embracing Destiny) — plus a discard, paid in resolveActionAbility
      return 1;
      case "SHD_256"://Mercenary Gunship
      return 4;
    case "TWI_105"://Steadfast Senator
      return 2;
    case "TWI_157"://Disaffected Senator
      return 2;
    case "TWI_056"://Compassionate Senator
      return 2;
    case "TWI_206"://Independent Senator
      return 2;
    case "JTL_050"://Phantom II
      return 1;
    //from upgrades
    case "SHD_155": return 2; //Heroic Resolve
    default: return 0;
  }
}

const SATINE: string = "TWI_047";

/** TWI_047 Satine Kryze grants her Action to every unit on either side. */
function SatineInPlay(): boolean {
  return [...GetUnitsForPlayer(1), ...GetUnitsForPlayer(2)].some(u => u.cardId === "TWI_047" && !Unit.FromInterface(u).LostAbilities());
}
