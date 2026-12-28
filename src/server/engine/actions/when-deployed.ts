import { AbilityDamageReplacement, ApplyDamagePrevention } from "@/server/engine/core-functions";
import { PendingResolution } from "@/server/engine/pending-resolution";
import { PlayerId } from "@/lib/engine/core-models";
import { GetGame, GetPlayer, GetUnitsForPlayer, UnitImmuneToEnemyCapture, ResourceTopCardOfDeck, IsLeaderUnit, AfterNonCombatUnitDamage, AllUnits, DealDamageToUnit, HealUnit, DefeatableNonLeaderUnitsAtOrBelowHp, optionalTarget, buildMaulChoice } from "@/server/engine/core-functions";
import { CardTitle, CardType } from "@/server/engine/card-db/generated";
import { Unit } from "@/server/engine/unit";
import { chooseFriendlyForPowerDamage } from "@/server/engine/actions/deal-power-damage";
import { CreateBeast, CreateCloneTrooper } from "@/server/engine/token-helpers";
import { DefeatedThisPhaseDiscardUnitsAtDiscount, KyloUpgradeFromDiscardOffer } from "@/server/engine/card-playability";

export function resolveWhenDeployed(
  cardId: string,
  player: PlayerId,
  log: string[],
): PendingResolution | null {
  const game = GetGame();
  if (!game) throw new Error("Game not found in resolveWhenDeployed");
  switch (cardId) {
    case "LAW_018": { // Lando Calrissian — "You may defeat a friendly Credit token. If you do, create 3."
      const pState = player === 1 ? game.currentGameState.player1 : game.currentGameState.player2;
      return (pState.supplemental.creditTokens ?? 0) < 1 ? null : { type: "ability-option", cardId: "LAW_018_deployed", player,
        helperText: "Defeat a Credit token to create 3?", yesLabel: "Defeat", noLabel: "Skip", onYes: null, continuation: null };
    }
    case "LAW_010": { // Leia Organa — "When Deployed: Choose a unit. Give an Experience token to
                      // that unit for each different aspect among units you control."
      const units010 = [
        ...game.currentGameState.player1.groundArena, ...game.currentGameState.player1.spaceArena,
        ...game.currentGameState.player2.groundArena, ...game.currentGameState.player2.spaceArena,
      ];
      if (units010.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "LAW_010_deployed",
        player,
        fromPlayIds: units010.map(u => u.playId),
        continuation: null,
      };
    }
    case "LOF_001": // Kylo Ren — "When Deployed: Play any number of upgrades from your discard pile on this unit
                    // (one at a time, paying their costs)." An offer repeated after each play.
      return KyloUpgradeFromDiscardOffer(game.currentGameState, player);
    case "SHD_006": { // Jabba the Hutt — "When Deployed: Another friendly unit captures an enemy
                      // non-leader unit." Mandatory; it does nothing without both a captor and a
                      // capturable enemy. Step 1 picks the captor.
      const self006 = GetPlayer(game.currentGameState, player).leader.deployedPlayId;
      const captors006 = GetUnitsForPlayer(player).filter(u => u.playId !== self006);
      const victims006 = GetUnitsForPlayer(player === 1 ? 2 : 1)
        .filter(u => !IsLeaderUnit(u) && !UnitImmuneToEnemyCapture(u));
      if (captors006.length === 0 || victims006.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "SHD_006_wd",
        player,
        fromPlayIds: captors006.map(u => u.playId),
        continuation: null,
      };
    }
    case "SEC_001": // Chancellor Palpatine — "When Deployed: The next card you play using Plot this
                    // phase costs 3 resources less." Spent by the Plot payment in dispatch-listener.
      game.currentGameState.currentEffects.push({ cardId: "SEC_001_next_plot", duration: "Phase", affectedPlayer: player });
      log.push(`${CardTitle("SEC_001")}: the next card you play using Plot this phase costs 3 less.`);
      return null;
    case "TWI_013": { // Mace Windu — "When Deployed: Deal 2 damage to each damaged enemy unit."
                      // Mandatory, targetless, and only DAMAGED enemies are hit.
      const damaged013 = AllUnits().filter(u => u.controller !== player && u.damage > 0);
      for (const victim of damaged013) {
        DealDamageToUnit(game.currentGameState, "TWI_013", victim.playId, 2, log);
      }
      return null;
    }
    case "LAW_002": { // Tobias Beckett — "When Deployed: Defeat any number of units you own but
                      // don't control. For each unit defeated this way, create a Credit token and
                      // draw a card." The pair to his leader-side giveaway: reclaim the value.
      const reclaimable002 = AllUnits().filter(u => u.owner === player && u.controller !== player);
      if (reclaimable002.length === 0) return null;
      return {
        type: "ability-target",
        cardId: "LAW_002_deployed",
        player,
        fromPlayIds: reclaimable002.map(u => u.playId),
        needsMultiple: true,
        maxTargets: reclaimable002.length,
        continuation: null,
      };
    }
    case "HMW_016": { // Maul (Old Master) — "When Deployed: You may play a unit that was defeated
                      // this phase from your discard pile. It costs 5 resources less." The
                      // defeated-this-phase test is the left-play ledger, so a unit discarded from
                      // hand or deck never qualifies — it was never in play to be defeated.
      const eligible016 = DefeatedThisPhaseDiscardUnitsAtDiscount(game.currentGameState, player, 5);
      if (eligible016.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "HMW_016",
        player,
        maxCount: 1,
        eligiblePlayIds: eligible016,
        costReduction: 5,
        continuation: null,
      };
    }
    case "IC27_003": { // Kylo Ren — "When Deployed: You may return a unit from your discard pile
                       // to your hand." Optional, so the pick can be left empty.
      const units003 = GetPlayer(game.currentGameState, player).discard
        .filter(d => CardType(d.cardId) === "Unit");
      if (units003.length === 0) return null;
      return {
        type: "return-from-discard",
        cardId: "IC27_003",
        player,
        maxCount: 1,
        eligiblePlayIds: units003.map(d => d.playId),
        optional: true,
        continuation: null,
      };
    }
    case "IC27_004": // Mace Windu — "When Deployed: Resource the top card of your deck."
      ResourceTopCardOfDeck(game.currentGameState, player, log, "IC27_004");
      return null;
    case "HMW_012": { // Poggle the Lesser — When Deployed: Create a Beast token.
      CreateBeast(game.currentGameState, player, log, "HMW_012");
      return null;
    }
    case "TWI_007": { // Captain Rex — When Deployed: Create a Clone Trooper token.
      CreateCloneTrooper(game.currentGameState, player, log, "TWI_007");
      return null;
    }
    case "SHD_015": { // Doctor Aphra — When Deployed: Choose 3 cards in your discard pile with
                      // different names. If you do, return 1 of them at random to your hand.
      const discard015 = (player === 1 ? game.currentGameState.player1 : game.currentGameState.player2).discard;
      const distinctNames015 = new Set(discard015.map(d => d.cardId));
      if (distinctNames015.size < 3) return null; // can't choose 3 different names — skip
      return {
        type: "return-from-discard",
        cardId: "SHD_015",
        player,
        maxCount: 3,
        eligiblePlayIds: discard015.map(d => d.playId),
        continuation: null,
      };
    }
    case "TWI_004": { // Yoda — When Deployed: You may discard a card from your deck. If you do,
                      // defeat an enemy non-leader unit that costs the same as or less than it.
      const deck004 = (player === 1 ? game.currentGameState.player1 : game.currentGameState.player2).deck;
      if (deck004.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "TWI_004",
        player,
        helperText: "Discard a card from your deck to defeat an enemy unit costing the same or less?",
        yesLabel: "Discard from deck",
        noLabel: "Skip",
        onYes: {
          type: "mill",
          cardId: "TWI_004",
          player,
          millingPlayer: player,
          count: 1,
          continuation: null,
        },
        continuation: null,
      };
    }
    case "SHD_002": { // Qi'ra — heal all damage from each unit, then deal floor(TotalHP/2) to each
      const gs = game.currentGameState;
      const allUnits = [
        ...gs.player1.groundArena,
        ...gs.player1.spaceArena,
        ...gs.player2.groundArena,
        ...gs.player2.spaceArena,
      ];
      for (const u of allUnits) {
        HealUnit(gs, u, u.damage);
      }
      for (const u of allUnits) {
        const unit = Unit.FromInterface(u);
        const damage = ApplyDamagePrevention(gs, u.playId, AbilityDamageReplacement(gs, cardId, player, u.playId, Math.floor(unit.TotalHP() / 2), log), log);
        if (damage <= 0) continue;
        const shieldIdx = u.upgrades.findIndex(upg => upg.cardId === "SOR_T02");
        if (shieldIdx !== -1) {
          u.upgrades.splice(shieldIdx, 1);
          log.push(`${CardTitle(u.cardId)}'s Shield token absorbed Qi'ra's damage.`);
        } else {
          u.damage += damage;
          if (damage > 0) AfterNonCombatUnitDamage(gs, u, damage, player);
          log.push(`Qi'ra dealt ${damage} damage to ${CardTitle(u.cardId)}.`);
        }
      }
      return null;
    }
    case "SOR_006": { // Emperor Palpatine — "When Deployed: Take control of a damaged non-leader unit."
      const gs = game.currentGameState;
      const eligible = [
        ...gs.player1.groundArena, ...gs.player1.spaceArena,
        ...gs.player2.groundArena, ...gs.player2.spaceArena,
      ].filter(u => !IsLeaderUnit(u) && u.damage > 0);
      if (eligible.length === 0) {
        log.push(`${CardTitle(cardId)}: no damaged non-leader units to take control of.`);
        return null;
      }
      return {
        type: "ability-target",
        cardId: "SOR_006_D",
        player,
        fromPlayIds: eligible.map(u => u.playId),
        continuation: null,
      };
    }
    case "TS26_03": // Maul — When Deployed: the same choice as his Action and On Attack.
      return buildMaulChoice(player, null);
    case "LAW_004": { // Aurra Sing — "When Deployed: You may defeat a non-leader unit with 5 or less remaining HP."
      const doomed004 = DefeatableNonLeaderUnitsAtOrBelowHp(player, 5);
      if (doomed004.length === 0) return null;
      return optionalTarget("LAW_004_wd", player, doomed004.map(u => u.playId),
        "Defeat a non-leader unit with 5 or less remaining HP?", { yesLabel: "Defeat" });
    }
    case "LAW_008": { // Director Krennic — When Deployed: Another friendly unit deals damage equal to its power to an enemy unit.
      const leader008 = (player === 1 ? game.currentGameState.player1 : game.currentGameState.player2).leader;
      return chooseFriendlyForPowerDamage("LAW_008_wd", player, { excludePlayId: leader008.deployedPlayId });
    }
    case "LOF_012": { // Rey — When Deployed: You may discard your hand. If you do, draw 2 cards.
      const hand012 = (player === 1 ? game.currentGameState.player1 : game.currentGameState.player2).hand;
      if (hand012.length === 0) return null; // nothing to discard — the option is meaningless
      return {
        type: "ability-option",
        cardId: "LOF_012_wd",
        player,
        helperText: "Discard your hand to draw 2 cards?",
        yesLabel: "Discard & draw 2",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "JTL_014": { // Admiral Trench — When Deployed: Reveal the top 4 cards of your deck. An
                      // opponent discards 2 of them. Draw 1 of the remaining cards and discard the other.
      const deck014 = (player === 1 ? game.currentGameState.player1 : game.currentGameState.player2).deck;
      if (deck014.length === 0) return null;
      // The top of the deck is the END of the array; reveal up to 4 from the top.
      const revealCount = Math.min(4, deck014.length);
      const revealed = deck014.splice(deck014.length - revealCount, revealCount)
        .map((c, i) => ({ tempId: String(i), cardId: c.cardId }));
      log.push(`${CardTitle("JTL_014")}: revealed the top ${revealed.length} card(s) of the deck.`);
      const opponent: PlayerId = player === 1 ? 2 : 1;
      return {
        type: "trench-reveal",
        cardId: "JTL_014",
        player,
        chooser: opponent,
        stage: "opponent-discard",
        revealed,
        continuation: null,
      };
    }
    default:
      return null;
  }
}
