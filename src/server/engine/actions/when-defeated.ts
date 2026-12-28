import { UpgradeBlanked } from "@/server/engine/named-cards";
import { goraxChoice } from "@/server/engine/actions/priority-phase";
import { GetOtherPlayer } from "@/server/engine/core-functions";
import { PlayerControlsCardWithTitle } from "@/server/engine/core-functions";
import { AllGroundUnits } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";
import { law185Offer, law195Offer } from "@/server/engine/actions/when-played";
import { ChooseOnePending, AbilityOptionPending, AbilityTargetPending, DeckSearchPending, MillPending, PendingResolution, SpreadDamagePending, SpreadTokensPending } from "@/server/engine/pending-resolution";
import { PlayerId } from "@/lib/engine/core-models";
import { UnitImmuneToEnemyBounce, AhsokasLightsabersOffer, BogaDiscardPick, WhenDefeatedAbilitiesSuppressed, buildAnnihilatorOffer, UnitTraits, AllUnits, HealBaseForPlayer, DealDamageToUnit, CanDisclose, DealDamageToBase, CaptureVictimsExistFor, IsLeaderUnit, DefeatableUpgradePlayIds, DrawCardForPlayer, DrawCardsForPlayer, GetGame, GetGameState, GetPlayer, GetUnitsForPlayer, HasTheForce, InitiativePlayer, UnitsWithAspect, mandatoryTarget, mandatoryUnitTarget, optionalTarget, buildTakeControlOfUpgrade, CreateForceToken, GrantPlayFromDiscardThisPhase, searchDeck, buildPurrgilUltraOffer, TraitContains, buildThrawnExperience, negotiatorResourceShuffle, ProfundityChoice, SavageOpressChoice } from "@/server/engine/core-functions";
import { ArmInvisibleHandDiscount } from "@/server/engine/card-playability";
import { IsTokenUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { CardCost, CardIsUnique, CardPower, CardTitle, CardType } from "@/server/engine/card-db/generated";
import { UpgradePowerOf } from "@/server/engine/card-db/upgrade-stats";
import { CreateCreditToken, GiveTokenUpgrade, CreateCloneTrooper, CreateBattleDroid, CreateTieFighter, CreateSpy, CreateMandalorianToken, GiveExperienceTokens, CreateBeast } from "@/server/engine/token-helpers";

/**
 * When Defeated abilities — called immediately after the unit is removed from
 * play and placed in the discard.
 */
export function resolveWhenDefeated(
  unit: Unit,
  player: PlayerId,
  causedByCombatDamage: boolean = false,
): PendingResolution | null {
  // A unit that had lost its abilities when it was defeated has no When Defeated — printed or
  // granted (SEC_038 Condemn's attacker dying mid-attack, Force Lightning, Imprisoned).
  // UnitHasWhenDefeatedAbility, which the deferred path uses, makes the same check.
  if (unit.LostAbilities() || WhenDefeatedAbilitiesSuppressed()) return null;
  // SEC_046: a named upgrade grants no When Defeated.
  const state = GetGame()?.currentGameState;
  if (unit.upgrades.some(u => UpgradeBlanked(state, u, unit))) {
    unit = Unit.FromInterface({ ...unit, upgrades: unit.upgrades.filter(u => !UpgradeBlanked(state, u, unit)) });
  }

  // TWI_103 Pyrrhic Assault: "For this phase, each friendly unit gains 'When Defeated: Deal 2
  // damage to an enemy unit.'" A granted trigger, so it is checked ahead of the unit's own printed
  // When Defeated and chains that ability on as its continuation.
  const gamePyrrhic = GetGame();
  const pyrrhicActive = gamePyrrhic?.currentGameState.currentEffects.some(
    e => e.cardId === "TWI_103" && e.affectedPlayer === player,
  ) ?? false;
  if (pyrrhicActive) {
    const enemies103 = GetUnitsForPlayer(player === 1 ? 2 : 1);
    if (enemies103.length > 0) {
      const own = withGrantedWhenDefeated(unit, player, withInspiringMentor(unit, player, resolveWhenDefeatedInner(unit, player, causedByCombatDamage)));
      return mandatoryTarget("TWI_103", player, enemies103.map(u => u.playId), own);
    }
  }

  return withGrantedWhenDefeated(unit, player, withInspiringMentor(unit, player, resolveWhenDefeatedInner(unit, player, causedByCombatDamage)));
}

/**
 * SHD_104 Inspiring Mentor (and its IC27_085 reprint): attached unit gains "When Defeated: Give an
 * Experience token to another friendly unit." Mandatory. The host is already out of the arena, so
 * every friendly unit left is "another"; they are read after the host's inline When Defeated
 * effects, so a token one of those created can take it. One prompt per Mentor, ahead of `rest`.
 */
/**
 * Upgrade-granted When Defeated prompts, chained like Inspiring Mentor's:
 *   TS26_52 Sith Traditions — "When Defeated: Give an Experience token to a friendly unit."
 *   TS26_35 Ahsoka's Lightsabers — "You may give a Shield token to an enemy unit. If you do, the next
 *     event you play this phase costs 2 resources less."
 */
function withGrantedWhenDefeated(unit: Unit, player: PlayerId, rest: PendingResolution | null): PendingResolution | null {
  let chain = rest;
  for (const up of unit.upgrades) {
    if (up.cardId === "JTL_073") { // Grim Valor
      const ready = AllUnits().filter(u => u.ready);
      if (ready.length > 0) chain = optionalTarget("JTL_073", player, ready.map(u => u.playId), "Exhaust a unit?", { yesLabel: "Exhaust", continuation: chain });
    }
    if (up.cardId === "TS26_52") {
      const friendly = GetUnitsForPlayer(player);
      if (friendly.length > 0) chain = mandatoryTarget("TS26_52", player, friendly.map(u => u.playId), chain);
    }
    if (up.cardId === "TS26_35") chain = AhsokasLightsabersOffer(player, chain) ?? chain;
    if (up.cardId === "SEC_039") { // Creditor's Claim
      const weak = AllUnits().filter(u => u.CurrentHP() <= 3);
      if (weak.length > 0) chain = optionalTarget("SEC_039", player, weak.map(u => u.playId), "Defeat a unit with 3 or less remaining HP?", { yesLabel: "Defeat", continuation: chain });
    }
  }
  return chain;
}

function withInspiringMentor(
  unit: Unit,
  player: PlayerId,
  rest: PendingResolution | null,
): PendingResolution | null {
  let chain = rest;
  const mentors = unit.upgrades.filter(u => u.cardId === "SHD_104" || u.cardId === "IC27_085").length;
  for (let i = 0; i < mentors; i++) {
    const friendly = GetUnitsForPlayer(player);
    if (friendly.length === 0) break;
    chain = mandatoryTarget("SHD_104", player, friendly.map(u => u.playId), chain);
  }
  return chain;
}

function resolveWhenDefeatedInner(
  unit: Unit,
  player: PlayerId,
  causedByCombatDamage: boolean = false,
): PendingResolution | null {
  // ASH_063 Bo-Katan's Gauntlet — each OTHER friendly non-token unit gains "When Defeated: Create a
  // Mandalorian token." One per Gauntlet.
  {
    const game063 = GetGame();
    if (game063 && !unit.IsTokenUnit()) {
      const grants063 = GetUnitsForPlayer(player).filter(u => u.cardId === "ASH_063" && u.playId !== unit.playId && !Unit.FromInterface(u).LostAbilities()).length;
      for (let i = 0; i < grants063; i++) CreateMandalorianToken(game063.currentGameState, player, game063.gameLog, "ASH_063");
    }
  }

  // TWI_169 Clone Cohort: attached unit gains "When Defeated: Create a Clone Trooper token." TWI_129
  // In Defense of Kamino grants the same to Republic units for the phase.
  {
    const game169 = GetGame();
    const grants169 = unit.upgrades.filter(u => u.cardId === "TWI_169").length
      + (game169?.currentGameState.currentEffects.filter(e => e.cardId === "TWI_129" && e.targetPlayId === unit.playId).length ?? 0);
    for (let i = 0; i < grants169 && game169; i++) CreateCloneTrooper(game169.currentGameState, player, game169.gameLog, "TWI_169");
  }

  // SEC_156 Nemik's Manifesto: attached unit gains "When Defeated: Deal 1 damage to each enemy base for each
  // other friendly Rebel unit." The host has left play, so every friendly Rebel still in play is "other".
  {
    const manifestos156 = unit.upgrades.filter(u => u.cardId === "SEC_156").length;
    const game156 = GetGame();
    if (manifestos156 > 0 && game156) {
      const rebels156 = GetUnitsForPlayer(player).filter(u => TraitContains(u.cardId, "Rebel", player, u.playId)).length;
      if (rebels156 > 0) {
        DealDamageToBase(game156.currentGameState, player === 1 ? 2 : 1, rebels156 * manifestos156, player);
        game156.gameLog.push(`${CardTitle("SEC_156")}: ${rebels156 * manifestos156} damage to the enemy base.`);
      }
    }
  }

  // TWI_218 Droid Cohort: attached unit gains "When Defeated: Create a Battle Droid token."
  const droidCohortCount = unit.upgrades.filter(u => u.cardId === "TWI_218").length;
  if (droidCohortCount > 0) {
    const game = GetGame();
    if (game) {
      for (let i = 0; i < droidCohortCount; i++) {
        CreateBattleDroid(game.currentGameState, player, game.gameLog, "TWI_218");
      }
    }
  }

  // ASH_134 Warrior's Legacy: attached unit gains "When Defeated: Create a Mandalorian token."
  {
    const game134 = GetGame();
    for (const up of unit.upgrades) {
      if (up.cardId === "ASH_134" && game134) CreateMandalorianToken(game134.currentGameState, player, game134.gameLog, "ASH_134");
    }
  }

  // LAW_141 Targeted For Removal — attached unit gains "When Defeated: An opponent creates Credit tokens equal
  // to this unit's cost." One batch per copy; the unit's PRINTED cost, with a cost-less card paying nothing.
  if (!unit.LostAbilities() && !WhenDefeatedAbilitiesSuppressed()) {
    const copies141 = unit.upgrades.filter(u => u.cardId === "LAW_141").length;
    const game141 = GetGame();
    if (copies141 > 0 && game141) {
      const foe141: PlayerId = player === 1 ? 2 : 1;
      const credits141 = (CardCost(unit.cardId) ?? 0) * copies141;
      for (let i = 0; i < credits141; i++) CreateCreditToken(game141.currentGameState, foe141, game141.gameLog, "LAW_141");
    }
  }

  // SHD_053 Second Chance: attached unit gains "When Defeated: For this phase, this unit's owner may
  // play it from their discard pile for free." The OWNER, not the controller — a stolen unit goes
  // home. The host kept its playId on the way to the discard, which is what the grant keys on. A
  // token is set aside rather than discarded, so it has nothing to replay.
  if (unit.upgrades.some(u => u.cardId === "SHD_053") && !unit.IsTokenUnit()) {
    const game053 = GetGame();
    if (game053) {
      GrantPlayFromDiscardThisPhase(game053.currentGameState, unit.owner as PlayerId, unit.playId, true, "SHD_053");
      game053.gameLog.push(`${CardTitle("SHD_053")}: ${CardTitle(unit.cardId)} may be played from the discard pile for free this phase.`);
    }
  }

  // TWI_001 Nala Se (deployed): each friendly Clone unit gains "When Defeated: Heal 2 damage from
  // your base." Mandatory and targetless. The dying unit is already out of the arena, so a Nala Se
  // found in GetUnitsForPlayer is a surviving source.
  if (unit.isClone || UnitTraits(unit).includes("Clone")) {
    const gameNala = GetGame();
    if (gameNala && GetUnitsForPlayer(player).some(u => u.cardId === "TWI_001" && !Unit.FromInterface(u).LostAbilities())) {
      HealBaseForPlayer(gameNala.currentGameState, player, 2, gameNala.gameLog, "TWI_001");
    }
  }

  // SHD_001 Gar Saxon (deployed): each friendly upgraded unit gains "When Defeated: You may return
  // an upgrade that was attached to this unit to its owner's hand." Only real (non-token) upgrades
  // can go to a hand. The dying unit still carries its upgrades on `unit.upgrades`.
  const garSaxonInPlay = GetUnitsForPlayer(player).some(u => u.cardId === "SHD_001" && !Unit.FromInterface(u).LostAbilities());
  if (garSaxonInPlay) {
    const returnable = unit.upgrades.filter(up => !IsTokenUpgrade(up.cardId));
    if (returnable.length > 0) {
      const data: Record<string, string | number> = {};
      for (const up of returnable) {
        data[up.playId] = up.cardId;
        data[`${up.playId}_owner`] = up.owner;
      }
      return {
        type: "ability-option",
        cardId: "SHD_001",
        player,
        helperText: `${CardTitle("SHD_001")}: return an upgrade from ${CardTitle(unit.cardId)} to its owner's hand?`,
        yesLabel: "Return an upgrade",
        noLabel: "Skip",
        onYes: {
          type: "choose-one",
          cardId: "SHD_001",
          player,
          options: returnable.map(up => ({ id: up.playId, label: CardTitle(up.cardId) ?? up.cardId })),
          data,
          continuation: resolveOwnWhenDefeated(unit, player, causedByCombatDamage),
        },
        continuation: resolveOwnWhenDefeated(unit, player, causedByCombatDamage),
      };
    }
  }

  // SOR_105 General Krell: each other friendly unit gains "When Defeated: You may draw a card."
  // The dying unit is already removed from the arena before this runs, so any Krell found
  // in GetUnitsForPlayer is a surviving unit — never the unit that just died.
  const krellInPlay = GetUnitsForPlayer(player).some(u => u.cardId === "SOR_105" && !Unit.FromInterface(u).LostAbilities());
  if (krellInPlay) {
    return {
      type: "ability-option",
      cardId: "SOR_105",
      player,
      helperText: `${CardTitle("SOR_105")}: draw a card?`,
      yesLabel: "Draw",
      noLabel: "Skip",
      onYes: null,
      continuation: resolveOwnWhenDefeated(unit, player, causedByCombatDamage),
    };
  }

  return resolveOwnWhenDefeated(unit, player, causedByCombatDamage);
}

/** Power of a unit that has just left play: printed power plus its upgrades' contributions. */
function LastKnownPower(unit: Unit): number {
  const fromUpgrades = unit.upgrades.reduce((sum, upg) => sum + UpgradePowerOf(upg.cardId), 0);
  return Math.max(0, (CardPower(unit.cardId) || 0) + fromUpgrades);
}

/**
 * "When Defeated: Deal N damage to a base." Mandatory, and "a base" means either one — the
 * controller picks, so it can be aimed at their own base when that is somehow useful.
 * A whole family of cards differ only in N, so they are data here rather than a case each.
 */
const WHEN_DEFEATED_BASE_DAMAGE: Record<string, number> = {
  "LAW_189": 2, // Cavern Angels X-Wing
};

/** The damage a card's "When Defeated: Deal N damage to a base" deals, or undefined. */
export function WhenDefeatedBaseDamage(cardId: string): number | undefined {
  return WHEN_DEFEATED_BASE_DAMAGE[cardId];
}

/**
 * "Look at the top card of a deck. You may discard it." — the second half, once the deck is known.
 * The card is named in the prompt (it is looked at), and the deck's owner rides in `sourcePlayId`.
 */
export function lookAtTopOfDeckOffer(cardId: string, player: PlayerId, deckOwner: PlayerId): AbilityOptionPending | null {
  const game = GetGame();
  if (!game) return null;
  const deck = GetPlayer(game.currentGameState, deckOwner).deck;
  const top = deck[deck.length - 1];
  if (!top) return null;
  return {
    type: "ability-option", cardId: `${cardId}_discard`, player, sourcePlayId: String(deckOwner),
    helperText: `The top card of ${deckOwner === player ? "your" : "the opponent's"} deck is ${CardTitle(top.cardId)}. Discard it?`,
    yesLabel: "Discard", noLabel: "Leave on top", onYes: null, continuation: null,
  };
}

function resolveOwnWhenDefeated(
  unit: Unit,
  player: PlayerId,
  causedByCombatDamage: boolean = false,
): PendingResolution | null {
  const baseDamage = WHEN_DEFEATED_BASE_DAMAGE[unit.cardId];
  if (baseDamage !== undefined) {
    return {
      // Keyed by the SOURCE card, not the shared mechanic: pending.cardId is what the game log,
      // the puzzle auto-responder and the "Puzzle Auto Target not set" message all read to name
      // the card. A generic id here makes every one of them say nothing useful.
      type: "ability-target",
      cardId: unit.cardId,
      player,
      fromPlayIds: [],
      fromZones: ["Base"],
      amount: baseDamage,
      continuation: null,
    };
  }

  switch (unit.cardId) {
    case "SEC_153": { // Luthen's Haulcraft — "You may choose an opponent and disclose … that opponent discards 2 cards."
      const needs153 = ["Aggression", "Aggression", "Heroism"];
      const game153 = GetGame();
      const foe153 = player === 1 ? game153?.currentGameState.player2 : game153?.currentGameState.player1;
      return !foe153 || foe153.hand.length === 0 || !CanDisclose(player, needs153) ? null
        : { type: "ability-option", cardId: "SEC_153", player, helperText: "Disclose to make your opponent discard 2 cards?", yesLabel: "Disclose", noLabel: "Skip",
          onYes: { type: "play-from-hand", cardId: "SEC_153", player, discloseNeeds: needs153, continuation: null }, continuation: null };
    }
    case "HMW_044": { // Ima-Gun Di — "If you control fewer resources than an opponent…"
      const gs044 = GetGame()?.currentGameState;
      if (!gs044) return null;
      const mine = player === 1 ? gs044.player1 : gs044.player2;
      const theirs = player === 1 ? gs044.player2 : gs044.player1;
      return mine.resources.length >= theirs.resources.length || mine.hand.length === 0 ? null
        : { type: "ability-option", cardId: "HMW_044", player, helperText: "Resource a card from your hand and the top card of your deck?",
          yesLabel: "Resource", noLabel: "Skip", continuation: null,
          onYes: { type: "discard-from-hand", targetPlayer: player, count: 1, resourceInstead: "HMW_044", thenResourceTopCard: true, continuation: null } };
    }
    case "HMW_188": // Giant Gorax
      return goraxChoice(player, null);
    case "TS26_26": { // Mother Talzin — look at an opponent's hand and discard a card from it.
      const gs26 = GetGame()?.currentGameState;
      const foe26 = player === 1 ? 2 : 1;
      return !gs26 || (foe26 === 1 ? gs26.player1 : gs26.player2).hand.length === 0 ? null
        : { type: "peek-hand", peekingPlayer: player, targetPlayer: foe26, mustDiscard: true, thenDrawForTarget: true, thenGrantUnitPlay: "TS26_26", continuation: null };
    }
    case "LOF_117": // Sifo-Dyas — Clone units with combined cost 4 or less from the top 8, playable free.
      return searchDeck("LOF_117", player, 8, "discard", { filter: { type: "Unit", trait: "Clone" }, maxCombinedCost: 4, freePlayFromDiscard: true });
    case "LOF_115": // Dagoyan Master — "When Defeated: You may use the Force." The search follows a Yes.
      return HasTheForce(player) ? { type: "ability-option", cardId: "LOF_115", player, helperText: "Use the Force to search for a Force unit?",
        yesLabel: "Use the Force", noLabel: "Skip", onYes: null, continuation: null } : null;
    case "IC27_078": // Anakin Skywalker (Destined for Darkness) — "When Defeated: Search your deck
                     // for a card named Darth Vader, reveal it, and draw it." Any printing, any type.
      return searchDeck("IC27_078", player, -1, "draw", { filter: { title: "Darth Vader" }, maxChoices: 1 });
    case "IC27_084": // Negotiator — shared with his On Attack.
      return negotiatorResourceShuffle(player, null);
    case "IC27_056": { // Allegiant General Pryde — "When Defeated: Give an Experience token to the
                       // friendly unit with the most power. (If multiple units are tied, choose
                       // one.)" Mandatory. A single strongest unit gets it without a prompt.
      const game056 = GetGame();
      const friendly056 = GetUnitsForPlayer(player);
      if (!game056 || friendly056.length === 0) return null;
      const power056 = (u: typeof friendly056[number]) => Unit.FromInterface(u).CurrentPower();
      const most056 = Math.max(...friendly056.map(power056));
      const tied056 = friendly056.filter(u => power056(u) === most056);
      if (tied056.length === 1) {
        GiveExperienceTokens(game056.currentGameState, tied056[0], 1, game056.gameLog, player, "IC27_056");
        return null;
      }
      return mandatoryTarget("IC27_056", player, tied056.map(u => u.playId));
    }
    case "IC27_045": { // Qi'ra (Survivor) — "When Defeated: Choose a unit. You may give an Experience
                       // token to it for each Experience token that was on this unit." The count is
                       // what she carried as she left play — her upgrades ride on `unit`.
      const xp045 = unit.upgrades.filter(u => u.cardId === "SOR_T01").length;
      const units045 = AllUnits();
      if (xp045 === 0 || units045.length === 0) return null;
      const offer045 = optionalTarget("IC27_045", player, units045.map(u => u.playId),
        `Give ${xp045} Experience token${xp045 > 1 ? "s" : ""} to a unit?`, { yesLabel: "Give" });
      (offer045.onYes as AbilityTargetPending).amount = xp045;
      return offer045;
    }
    case "JTL_220": { // Skyway Cloud Car — "When Defeated: You may return a non-leader unit with 2 or less
                      // power to its owner's hand." Power is read live; either side's unit.
      const small220 = AllUnits().filter(u => !IsLeaderUnit(u)
        && Unit.FromInterface(u).CurrentPower() <= 2
        && (u.controller === player || !UnitImmuneToEnemyBounce(u)));
      if (small220.length === 0) return null;
      return optionalTarget("JTL_220", player, small220.map(u => u.playId),
        "Return a unit with 2 or less power to its owner's hand?", { yesLabel: "Return" });
    }
    case "IC27_156": // reprint of LOF_194
    case "LOF_194": // J-Type Nubian Starship — "When Defeated: Discard a card from your hand."
    case "TWI_208": { // Favorable Delegate — same text. Mandatory; nothing to do with an empty hand.
      const game194 = GetGame();
      if (!game194 || GetPlayer(game194.currentGameState, player).hand.length === 0) return null;
      return { type: "discard-from-hand", targetPlayer: player, count: 1, continuation: null };
    }
    case "ASH_045": { // Reanimated Night Trooper — "Look at the top card of a deck. You may discard it."
      const game45 = GetGame();
      if (!game45) return null;
      const decks45 = ([player, GetOtherPlayer(player)] as PlayerId[]).filter(p => GetPlayer(game45.currentGameState, p).deck.length > 0);
      if (decks45.length === 0) return null;
      if (decks45.length === 1) return lookAtTopOfDeckOffer("ASH_045", player, decks45[0]);
      return {
        type: "choose-one", cardId: "ASH_045", player,
        options: decks45.map(p => ({ id: String(p), label: p === player ? "Your deck" : "Opponent's deck" })),
        continuation: null,
      } satisfies ChooseOnePending;
    }
    case "TS26_39": { // Captain Vaughn — "Search the top 3 cards of your deck for a card and draw it. Then, put a card from your hand on top of your deck."
      // The hand pick is resolved lazily (the drawn card isn't in hand yet), and dropped if the hand ends up empty.
      const putBack39: PendingResolution = { type: "hand-to-deck", cardId: "TS26_39", player, destination: "top", continuation: null };
      return searchDeck("TS26_39", player, 3, "draw", { maxChoices: 1, continuation: putBack39 }) ?? putBack39;
    }
    case "LOF_064": { // Tauntaun — "You may give a Shield token to a damaged non-Vehicle unit."
      const hurt64 = AllUnits().filter(u => u.damage > 0 && !TraitContains(u.cardId, "Vehicle", u.controller, u.playId));
      return hurt64.length > 0
        ? optionalTarget("LOF_064", player, hurt64.map(u => u.playId), "Give a Shield token to a damaged non-Vehicle unit?", { yesLabel: "Give Shield" })
        : null;
    }
    case "TS26_54": { // Wartime Mercenaries — "An opponent may give an Experience token to a unit."
      const units54 = AllUnits();
      return units54.length > 0
        ? optionalTarget("TS26_54", player === 1 ? 2 : 1, units54.map(u => u.playId), "Give an Experience token to a unit?", { yesLabel: "Give Experience" })
        : null;
    }
    case "TS26_76": { // Wartime Profiteer — "Each opponent may ready a resource." Always taken: it only helps them.
      const game76 = GetGame();
      if (game76) {
        const spent = GetPlayer(game76.currentGameState, player === 1 ? 2 : 1).resources.find(r => !r.ready);
        if (spent) {
          spent.ready = true;
          game76.gameLog.push(`${CardTitle("TS26_76")}: the opponent readied a resource.`);
        }
      }
      return null;
    }
    case "ASH_058":   // Duchess's Protector
    case "ASH_080": { // Covert Believers — "When Defeated: Create a Mandalorian token."
      const gameMando = GetGame();
      if (gameMando) CreateMandalorianToken(gameMando.currentGameState, player, gameMando.gameLog, unit.cardId);
      return null;
    }
    case "SEC_132": { // Imperial Occupier — "When Defeated: Create a Spy token."
                      // Mandatory and targetless, so it resolves with no prompt.
      const game132 = GetGame();
      if (game132) CreateSpy(game132.currentGameState, player, game132.gameLog, "SEC_132");
      return null;
    }
    case "LAW_059": { // Highsinger — "When Defeated: Give an Experience token to a friendly
                      // Aggression unit." Aggression here, unlike the Command half on his When
                      // Played, and with no "another" — though he has already left the arena.
      const aggression059 = UnitsWithAspect("Aggression").filter(u => u.controller === player);
      if (aggression059.length === 0) return null;
      return mandatoryTarget("LAW_059", player, aggression059.map(u => u.playId));
    }
    case "ASH_191": { // Shin Hati's Fiend Fighter — "When Defeated: You may give 2 Advantage
                      // tokens to a unit. If this unit wasn't defeated by combat damage, you
                      // may give 3 Advantage tokens to that unit instead."
      const allUnits191 = AllUnits();
      if (allUnits191.length === 0) return null;
      const amount191 = causedByCombatDamage ? 2 : 3;
      return optionalTarget(`ASH_191_${amount191}`, player, allUnits191.map(u => u.playId),
        `Give ${amount191} Advantage tokens to a unit?`, { yesLabel: `Give ${amount191}` });
    }
    case "ASH_050": { // Morgan Elsbeth — "When Defeated: You may give a unit –2/–2 for this phase."
      const allUnits050 = AllUnits();
      if (allUnits050.length === 0) return null;
      return optionalTarget("ASH_050", player, allUnits050.map(u => u.playId),
        "Give a unit –2/–2 for this phase?", { yesLabel: "Give –2/–2" });
    }
    case "JTL_040": { // Fleet Interdictor — "When Defeated: You may defeat a space unit that costs 3 or less."
      const g040 = GetGame();
      if (!g040) return null;
      const cheap040 = AllUnits().filter(u => (CardCost(u.cardId) ?? 0) <= 3 && [...g040.currentGameState.player1.spaceArena, ...g040.currentGameState.player2.spaceArena].some(s => s.playId === u.playId));
      if (cheap040.length === 0) return null;
      return optionalTarget("JTL_040", player, cheap040.map(u => u.playId), "Defeat a space unit that costs 3 or less?", { yesLabel: "Defeat" });
    }
    case "JTL_071": // CR90 Relief Runner — "When Defeated: Heal up to 3 damage from a unit or base."
      return { ...mandatoryTarget("JTL_071", player, [...AllUnits().map(u => u.playId), "player1.base", "player2.base"]), fromZones: ["Base"] };
    case "JTL_090": { // Executor — "When Defeated: Create 3 TIE Fighter tokens."
      const g090 = GetGame();
      for (let i = 0; i < 3 && g090; i++) CreateTieFighter(g090.currentGameState, player, g090.gameLog, "JTL_090");
      return null;
    }
    case "JTL_154": // Profundity — the same as its When Played.
      return ProfundityChoice(player, null);
    case "LOF_057": // Owen Lars — "When Defeated: Search the top 5 cards of your deck for a Force unit, reveal it, and draw it."
      return searchDeck("LOF_057", player, 5, "draw", { filter: { type: "Unit", trait: "Force" }, maxChoices: 1 });
    case "LOF_137": // Savage Opress — the same as his When Played.
      return SavageOpressChoice(player, undefined, null);
    case "LOF_200": { // Qui-Gon Jinn — "When Defeated: You may choose a non-leader ground unit. Its owner puts it on
                      // the top or bottom of their deck."
      const g200 = GetGame();
      if (!g200) return null;
      const ground200 = [...g200.currentGameState.player1.groundArena, ...g200.currentGameState.player2.groundArena].filter(u => !IsLeaderUnit(u));
      if (ground200.length === 0) return null;
      return optionalTarget("LOF_200", player, ground200.map(u => u.playId), "Put a non-leader ground unit on the top or bottom of its owner's deck?", { yesLabel: "Choose" });
    }
    case "SEC_094": // Mina Bonteri — "When Defeated: You may disclose Command Command Heroism. If you do, draw a card."
      if (!CanDisclose(player, ["Command", "Command", "Heroism"])) return null;
      return { type: "ability-option", cardId: "SEC_094", player, revealsFromHand: player, helperText: "Disclose Command, Command and Heroism to draw a card?", yesLabel: "Disclose", noLabel: "Skip", continuation: null } as PendingResolution;
    case "LOF_159": { // Jedi In Hiding — "When Defeated: You may use the Force. If you do, each opponent discards a card."
      if (!HasTheForce(player)) return null;
      return { type: "ability-option", cardId: "LOF_159", player, helperText: "Use the Force to make your opponent discard a card?", yesLabel: "Use the Force", continuation: null } as PendingResolution;
    }
    case "LOF_180": { // Deceptive Shade — "When Defeated: The next unit you play this phase gains Ambush for this phase."
      const g180 = GetGame();
      g180?.currentGameState.currentEffects.push({ cardId: "LOF_180_armed", duration: "Phase", affectedPlayer: player });
      return null;
    }
    case "TWI_043": { // Outspoken Representative — "When Defeated: Create a Clone Trooper token."
      const g043 = GetGame();
      if (g043) CreateCloneTrooper(g043.currentGameState, player, g043.gameLog, "TWI_043");
      return null;
    }
    case "TWI_235": { // Battle Droid Legion — "When Defeated: Create 3 Battle Droid tokens."
      const g235 = GetGame();
      for (let i = 0; i < 3 && g235; i++) CreateBattleDroid(g235.currentGameState, player, g235.gameLog, "TWI_235");
      return null;
    }
    case "TWI_247": { // AT-TE Vanguard — "When Defeated: Create 2 Clone Trooper tokens."
      const g247 = GetGame();
      for (let i = 0; i < 2 && g247; i++) CreateCloneTrooper(g247.currentGameState, player, g247.gameLog, "TWI_247");
      return null;
    }
    case "TWI_104": { // Obedient Vanguard — "When Defeated: You may give a Trooper unit +2/+2 for this phase."
      const troopers104 = AllUnits().filter(u => TraitContains(u.cardId, "Trooper", u.controller, u.playId));
      if (troopers104.length === 0) return null;
      return optionalTarget("TWI_104", player, troopers104.map(u => u.playId), "Give a Trooper unit +2/+2 for this phase?", { yesLabel: "Give +2/+2" });
    }
    case "IBH_082": // reprint of TWI_148
    case "IBH_085": // reprint of TWI_148
    case "TWI_148": { // Senatorial Corvette — "When Defeated: Each opponent discards a card from their hand."
      const opp148: PlayerId = player === 1 ? 2 : 1;
      const g148 = GetGame();
      if (!g148 || GetPlayer(g148.currentGameState, opp148).hand.length === 0) return null;
      return { type: "discard-from-hand", targetPlayer: opp148, count: 1, continuation: null };
    }
    case "TWI_164": // Hevy — resolved in dispatch-listener (resolveWhenDefeatedWithThrawn), which sweeps.
      return null;
    case "SHD_107": { // Enterprising Lackeys — "When Defeated: You may defeat a friendly resource. If you
                      // do, put this unit into play as a resource." The card waits in the discard
                      // under the playId it kept.
      const game107 = GetGame();
      if (!game107 || unit.IsTokenUnit() || GetPlayer(game107.currentGameState, player).resources.length === 0) return null;
      return {
        type: "ability-option", cardId: "SHD_107", player, sourcePlayId: unit.playId,
        helperText: "Defeat a friendly resource to put Enterprising Lackeys into play as a resource?", yesLabel: "Defeat a resource",
        continuation: null,
      };
    }
    case "SHD_058": { // Val — "When Defeated: Give 2 Experience tokens to a friendly unit." Mandatory.
      const friends058 = GetUnitsForPlayer(player);
      if (friends058.length === 0) return null;
      // Collected first, her own Bounty can defeat the friendly units listed here.
      return mandatoryUnitTarget("SHD_058_wd", player, friends058.map(u => u.playId));
    }
    case "LAW_116": { // Rodian Bondsman — "When Defeated: Each player creates a Credit token."
      const game116 = GetGame();
      if (!game116) return null;
      for (const p of [1, 2] as PlayerId[]) CreateCreditToken(game116.currentGameState, p, game116.gameLog, "LAW_116");
      return null;
    }
    case "LAW_142": { // Scarif Lieutenant — "When Defeated: Give an Experience token to a friendly Rebel unit."
      const rebels142 = GetUnitsForPlayer(player).filter(u => TraitContains(u.cardId, "Rebel", u.controller, u.playId));
      if (rebels142.length === 0) return null;
      return mandatoryUnitTarget("LAW_142", player, rebels142.map(u => u.playId));
    }
    case "LAW_185": return law185Offer(player, undefined, null); // Ben Solo — "Ready another friendly unit. It can't be attacked this phase."
    case "LAW_195": return law195Offer(player, null);            // Overcharged Transport — "You may defeat an upgrade attached to a space unit."
    case "LAW_091": { // Val (It's Been a Ride, Babe) — "When Defeated: Give a Shield token to an enemy unit." Mandatory.
      const enemies091 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies091.length === 0) return null;
      return mandatoryUnitTarget("LAW_091_wd", player, enemies091.map(u => u.playId));
    }
    case "JTL_221": { // Stolen AT-Hauler — "Choose an opponent. For this phase, they may play this unit from
                      // its owner's discard pile for free." The one opponent is chosen automatically. A
                      // token is set aside rather than discarded, so it has nothing to play.
      const game221 = GetGame();
      if (!game221 || unit.IsTokenUnit()) return null;
      const opponent221 = player === 1 ? 2 : 1;
      GrantPlayFromDiscardThisPhase(game221.currentGameState, opponent221, unit.playId, true, "JTL_221", undefined, true);
      game221.gameLog.push(`${CardTitle("JTL_221")}: Player ${opponent221} may play ${CardTitle(unit.cardId)} from its owner's discard pile for free this phase.`);
      return null;
    }
    case "HMW_109": { // Tireless Magnaguard — "If this unit had 5 or more power, for this phase you may
                      // play this unit from your discard pile for free and give 2 Weakness tokens
                      // to it." Power as it left play; the Weakness pair is attached by
                      // playFromDiscard when the grant is spent.
      const game109 = GetGame();
      if (!game109 || unit.IsTokenUnit() || LastKnownPower(unit) < 5) return null;
      GrantPlayFromDiscardThisPhase(game109.currentGameState, unit.owner as PlayerId, unit.playId, true, "HMW_109");
      game109.gameLog.push(`${CardTitle("HMW_109")}: may be played from the discard pile for free this phase.`);
      return null;
    }
    case "HMW_196": { // Qimir (Everyone Has a Weakness) — "You may discard the top card of your deck. If it's
                      // not Villainy, give a Weakness token to an enemy unit." With no card on top there
                      // is nothing to discard, so nothing to offer.
      const game196 = GetGame();
      if (!game196 || GetPlayer(game196.currentGameState, player).deck.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "HMW_196",
        player,
        helperText: "Discard the top card of your deck? If it's not Villainy, give a Weakness token to an enemy unit.",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      } satisfies AbilityOptionPending;
    }
    case "HMW_087": { // Venomous Wyyyshokk — "When Defeated: You may give a Weakness token to a
                      // damaged unit." Either side's.
      const damaged087 = AllUnits().filter(u => u.damage > 0);
      if (damaged087.length === 0) return null;
      return optionalTarget("HMW_087", player, damaged087.map(u => u.playId),
        "Give a Weakness token to a damaged unit?", { yesLabel: "Give Weakness" });
    }
    case "HMW_122": // Boga — "When Played/When Defeated: choose a non-vehicle unit in your discard pile
                    // not named Boga; for this phase you may play it from there for 1 less." She is
                    // already in the pile by now, and her own name keeps her out of it.
      return BogaDiscardPick(player);
    case "HMW_144": { // Howler Pack — "When Played/When Defeated: Create a Beast token."
      const game144 = GetGame();
      if (!game144) return null;
      CreateBeast(game144.currentGameState, player, game144.gameLog, "HMW_144");
      return null;
    }
    case "HMW_059": { // Clone X Assassin — "When Defeated: You may give a Weakness token to a unit."
                      // "A unit" is unqualified, so either side's units qualify.
      const allUnits059 = AllUnits();
      if (allUnits059.length === 0) return null;
      return optionalTarget("HMW_059", player, allUnits059.map(u => u.playId),
        "Give a Weakness token to a unit?", { yesLabel: "Give Weakness" });
    }
    case "ASH_167": { // Flarestar Attack Shuttle — same effect as its When Played.
      const allUnits167 = AllUnits();
      if (allUnits167.length === 0) return null;
      return optionalTarget("ASH_167", player, allUnits167.map(u => u.playId),
        "Give an Advantage token to a unit?", { yesLabel: "Give token" });
    }
    case "ASH_165": { // Clan Vizsla Soldier — "When Defeated: You may defeat an upgrade."
      const upgrades165 = DefeatableUpgradePlayIds(player);
      if (upgrades165.length === 0) return null;
      return optionalTarget("ASH_165", player, upgrades165,
        "Defeat an upgrade?", { yesLabel: "Defeat" });
    }
    case "ASH_153": { // Green Leader — "When Defeated: You may deal 2 damage to a unit."
      const allUnits153 = AllUnits();
      if (allUnits153.length === 0) return null;
      return optionalTarget("ASH_153", player, allUnits153.map(u => u.playId),
        "Deal 2 damage to a unit?", { yesLabel: "Deal 2" });
    }
    case "JTL_242": // Shuttle ST-149 — When Played/When Defeated: may take control of a token upgrade and attach it to a different eligible unit.
      return buildTakeControlOfUpgrade("JTL_242", player,
        upg => IsTokenUpgrade(upg.cardId),
        "Take control of a token upgrade and attach it to a different eligible unit?", null);
    case "LOF_097": { // Eeth Koth — "When Defeated: You may use the Force. If you do, put this card
                      // into play as a resource." (Exhausted — no "and ready it" clause.)
      if (!HasTheForce(player)) return null; // no token to spend → no prompt
      return {
        type: "ability-option",
        cardId: "LOF_097",
        player,
        sourcePlayId: unit.playId, // locates the card in the discard
        helperText: `Use the Force to put ${CardTitle("LOF_097")} into play as a resource?`,
        yesLabel: "Use the Force",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_083": // Superlaser Technician (SOR_083 / SHD_085 reprint): "When Defeated: You may put this unit into play as a resource and ready it."
    case "SHD_085": {
      return {
        type: "ability-option",
        cardId: unit.cardId,
        player,
        sourcePlayId: unit.playId,
        helperText: "Put Superlaser Technician into play as a ready resource?",
        yesLabel: "Put into play",
        noLabel: "Decline",
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_147": // Black One — "When Played/When Defeated: You may discard your hand. If you do, draw 3 cards."
      return {
        type: "ability-option",
        cardId: "SOR_147",
        player,
        helperText: "Discard your hand and draw 3 cards?",
        yesLabel: "Discard & Draw 3",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    case "SOR_145": { //K-2SO "When Defeated: For each opponent, choose one: either deal 3 damage to that player's base, or that player discards a card from their hand."
      const opponent = player === 1 ? 2 : 1;
      return {
        type: "when-defeated-choice",
        defeatedCardId: unit.cardId,
        defeatedPlayId: unit.playId,
        controlledBy: player,
        options: [`deal_base_damage=${opponent},3`, `player_discards_from_hand=${opponent},1`],
      };
    }
    case "HMW_056": { // Yoda (Trickster in Exile) — "When Defeated: You may put this card from YOUR
                      // discard pile on top of your deck. If you do, heal 2 damage from a base."
                      // A stolen Yoda goes to its owner's discard, which isn't "your" discard pile
                      // for the controller resolving this, so there is nothing to offer.
      if (!GetPlayer(GetGameState(), player).discard.some(c => c.playId === unit.playId)) return null;
      return {
        type: "ability-option",
        cardId: "HMW_056",
        player,
        sourcePlayId: unit.playId, // locates the card in the discard pile
        helperText: `Put ${CardTitle("HMW_056")} on top of your deck? If you do, heal 2 damage from a base.`,
        yesLabel: "Put on top",
        noLabel: "Leave it in the discard",
        onYes: null,
        continuation: null,
      };
    }
    case "LAW_159": { // Expendable Mercenary — "When Defeated: You may resource this unit from its
                      // owner's discard pile." The ability belongs to its controller; the card is
                      // in its OWNER's discard (that's the distinction the text draws).
      return {
        type: "ability-option",
        cardId: "LAW_159",
        player, // the controller at the time it was defeated
        sourcePlayId: unit.playId, // locates the card in the discard pile
        helperText: `Resource ${CardTitle("LAW_159")} from its owner's discard pile?`,
        yesLabel: "Resource it",
        noLabel: "Leave it in the discard",
        amount: unit.owner, // whose discard pile to take it from
        onYes: null,
        continuation: null,
      };
    }
    case "SOR_204": { // Greedo — When Defeated: You may discard a card from your deck. If it's not a unit, deal 2 damage to a ground unit.
      const gs204 = GetGameState();
      const deck204 = player === 1 ? gs204.player1.deck : gs204.player2.deck;
      if (deck204.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "SOR_204",
        player,
        helperText: "Discard the top card of your deck?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: {
          type: "mill",
          cardId: "SOR_204",
          player,
          millingPlayer: player,
          count: 1,
          continuation: null,
        } satisfies MillPending,
        continuation: null,
      };
    }
    case "LOF_213": { // The Legacy Run — When Defeated: Deal 6 damage divided as you choose among enemy units.
      const opponent213 = player === 1 ? 2 : 1;
      const enemies213 = GetUnitsForPlayer(opponent213);
      if (enemies213.length === 0) return null;
      return {
        type: "spread-damage",
        cardId: unit.cardId,
        player,
        totalDamage: 6,
        optional: false,
        eligiblePlayIds: enemies213.map(u => u.playId),
        continuation: null,
      } satisfies SpreadDamagePending;
    }
    case "IC27_015": // reprint of JTL_033
    case "JTL_033": { // Onyx Squadron Brute — When Defeated: Heal 2 damage from a base.
      return mandatoryTarget("JTL_033", player, ["player1.base", "player2.base"]);
    }
    case "JTL_132": // First Order Stormtrooper — the When Defeated half of "On Attack/When Defeated:
                    // Deal 1 indirect damage to a player."
      return {
        type: "choose-indirect-target",
        cardId: "JTL_132",
        sourcePlayer: player,
        totalDamage: 1,
        continuation: null,
      };
    case "JTL_041": // Annihilator — the When Defeated half. "Enemy" is relative to the player who
                    // controlled Annihilator when it was defeated.
      return buildAnnihilatorOffer(player);
    case "JTL_183": // Zygerrian Starhopper — "When Defeated: Deal 2 indirect damage to a player."
      return {
        type: "choose-indirect-target",
        cardId: "JTL_183",
        sourcePlayer: player,
        totalDamage: 2,
        continuation: null,
      };
    case "JTL_162": // Droid Missile Platform — "When Defeated: Deal 3 indirect damage to a player."
      // Fires mid-combat, so the continuation the caller appends to this chain is what carries the
      // rest of the attack. That is why choose-indirect-target has a continuation at all.
      return {
        type: "choose-indirect-target",
        cardId: "JTL_162",
        sourcePlayer: player,
        totalDamage: 3,
        continuation: null,
      };
    case "JTL_087": { // TIE Ambush Squadron — When Defeated: Create a TIE Fighter token.
      const game087 = GetGame();
      if (!game087) return null;
      CreateTieFighter(game087.currentGameState, player, game087.gameLog, "JTL_087");
      return null;
    }
    case "JTL_039": { // Chimaera — When Defeated: Create 2 TIE Fighter tokens.
      const game039 = GetGame();
      if (!game039) return null;
      CreateTieFighter(game039.currentGameState, player, game039.gameLog, "JTL_039");
      CreateTieFighter(game039.currentGameState, player, game039.gameLog, "JTL_039");
      return null;
    }
    case "JTL_104": { // Raddus — When Defeated: Deal damage equal to this unit's power to an enemy unit.
      const opponent104 = player === 1 ? 2 : 1;
      const enemies104 = GetUnitsForPlayer(opponent104);
      if (enemies104.length === 0) return null;
      // CR 8.11 last known information — Raddus has already left play, so its power can't be
      // recomputed live. Carry printed power + upgrade contributions as the `amount`.
      const power104 = LastKnownPower(unit);
      if (power104 <= 0) return null;
      return {
        type: "ability-target",
        cardId: "JTL_104",
        player,
        fromPlayIds: enemies104.map(u => u.playId),
        amount: power104,
        continuation: null,
      };
    }
    case "IC27_048": // Desperate Commando (reprint of JTL_060)
    case "JTL_060": { // Desperate Commando — When Defeated: You may give a unit –1/–1 for this phase.
      const units060 = AllUnits();
      if (units060.length === 0) return null;
      return optionalTarget("JTL_060", player, units060.map(u => u.playId),
        "Give a unit –1/–1 for this phase?");
    }
    case "IC27_144": { // Jango Fett (Straight Shooter) — "You may discard a card from your hand. If you
                       // do, return an event from your discard pile to your hand." The card discarded
                       // may itself be that event, so an event in hand OR discard makes it worth asking.
      const game144 = GetGame();
      if (!game144) return null;
      const pState144 = GetPlayer(game144.currentGameState, player);
      if (pState144.hand.length === 0) return null;
      if (![...pState144.hand, ...pState144.discard].some(c => CardType(c.cardId) === "Event")) return null;
      return {
        type: "ability-option",
        cardId: "IC27_144",
        player,
        helperText: "Discard a card from your hand to return an event from your discard pile to your hand?",
        yesLabel: "Discard",
        noLabel: "Skip",
        onYes: { type: "discard-from-hand", targetPlayer: player, count: 1, thenReturnEventFor: "IC27_144", continuation: null },
        continuation: null,
      };
    }
    case "IC27_116": { // Black One (Draw Fire, Twice) — "When Played/When Defeated: Draw a card."
      const game116 = GetGame();
      if (game116) DrawCardForPlayer(game116.currentGameState, game116.gameLog, player);
      return null;
    }
    case "IC27_124": // K-2SO (Evacuate the Vault Door) — "When Defeated: Deal 5 damage to each enemy
                     // unit and each enemy base." Queued like HK-87 below, so what it defeats is swept.
      GetGame()?.currentGameState.triggerBag.push({
        triggerType: "when-defeated",
        cardId: "IC27_124_blast",
        fromPlayer: player,
        playId: unit.playId,
      });
      return null;
    case "LOF_235": // HK-87 Assassin Droid — "When Defeated: Deal 2 damage to each ground unit."
    case "IC27_182": { // reprint of LOF_235. Automatic, but queued rather than dealt here: the units
                       // it defeats must be swept, and the trigger bag's drain is where that happens.
      GetGame()?.currentGameState.triggerBag.push({
        triggerType: "when-defeated",
        cardId: "LOF_235_blast",
        fromPlayer: player,
        playId: unit.playId,
      });
      return null;
    }
    case "SEC_119": { // Crucible — Give an Experience token to each other friendly unit. She is
                      // already out of the arena by now, so every remaining friendly unit is
                      // "other". Automatic: no choice to present, so this returns null.
      const gs119 = GetGameState();
      for (const u of GetUnitsForPlayer(player)) {
        GiveTokenUpgrade(gs119, u, "SOR_T01", player);
        GetGame()?.gameLog.push(`${CardTitle("SEC_119")}: gave Experience to ${CardTitle(u.cardId)}.`);
      }
      return null;
    }
    case "LOF_031": { // Karis — When Defeated: You may use the Force. If you do, give a unit –2/–2 for this phase.
      if (!HasTheForce(player)) return null;
      if (AllUnits().length === 0) return null; // nothing to debuff — don't burn the Force token
      return {
        type: "ability-option",
        cardId: "LOF_031",
        player,
        helperText: "Use the Force to give a unit –2/–2 for this phase?",
        yesLabel: "Use the Force",
        noLabel: "Skip",
        onYes: null, // the Force is spent in the Yes handler, which then asks for the target
        continuation: null,
      };
    }
    case "SEC_148": { // Karis Nemik — When Defeated: You may disclose Aggression+Heroism.
                      // If you do, create a Spy token and ready it.
      if (!CanDisclose(player, ["Aggression", "Heroism"])) return null;
      return {
        type: "ability-option",
        cardId: "SEC_148",
        player,
        helperText: "Disclose Aggression + Heroism to create a ready Spy token?",
        yesLabel: "Disclose",
        noLabel: "Skip",
        onYes: { type: "play-from-hand", cardId: "SEC_148", player },
        continuation: null,
      };
    }
    case "ASH_195": { // Helgait — "When Defeated: You may distribute a number of Advantage tokens
                      // equal to this unit's power among friendly units (divided as you choose)."
      const friendly195 = GetUnitsForPlayer(player);
      if (friendly195.length === 0) return null;
      // CR 8.11 last known information: the unit is already out of play, so its power can't be
      // recomputed live (CurrentPower would look itself up in an arena it has left). Take the
      // printed power plus whatever its upgrades were giving it as it left.
      const tokens195 = LastKnownPower(unit);
      if (tokens195 <= 0) return null;
      return {
        type: "spread-tokens",
        cardId: "ASH_195",
        player,
        totalTokens: tokens195,
        optional: true,
        eligiblePlayIds: friendly195.map(u => u.playId),
        continuation: null,
      } satisfies SpreadTokensPending;
    }
    case "SEC_193": { // Grand Admiral Thrawn — "When Defeated: A friendly unit captures an enemy
                      // non-leader unit in the same arena." Step 1 picks the captor.
      const friendly193 = GetUnitsForPlayer(player);
      if (friendly193.length === 0) return null;
      // Only units that actually have an enemy non-leader unit in their arena can capture.
      const captors193 = friendly193.filter(u => CaptureVictimsExistFor(u));
      if (captors193.length === 0) return null;
      return mandatoryTarget("SEC_193_wd", player, captors193.map(u => u.playId));
    }
    case "LAW_097":   // Imperial Door Technician — "When Defeated: Heal 2 damage from your base."
    case "IBH_015":   // Tauntaun Mount — same text, three printings.
    case "IBH_028":
    case "IBH_051": {
      // "your" = the controller of the unit as it was defeated, which is what `player` holds.
      // HealBaseForPlayer clamps to the damage present and honours TWI_132's healing lock.
      const game097 = GetGame();
      if (game097) HealBaseForPlayer(game097.currentGameState, player, 2, game097.gameLog, unit.cardId);
      return null;
    }
    case "ASH_027":   // Enoch — "When Defeated: You may deal up to 6 damage to your base. The next unit
    case "ASHP_001": { // you play this phase costs 1 resource less for every 2 damage dealt this way."
                       // 0 is the decline; the discount is worked out from what was actually dealt.
      const amounts027 = ["0", "1", "2", "3", "4", "5", "6"];
      return {
        type: "choose-one",
        cardId: unit.cardId,
        player,
        options: amounts027.map(n => ({
          id: n,
          label: n === "0" ? "Deal no damage" : `Deal ${n} to your base (next unit −${Math.floor(Number(n) / 2)})`,
        })),
        continuation: null,
      };
    }
    case "ASH_028": { // Paz Vizsla — "When Defeated: If this unit wasn't defeated by combat damage,
                      // create 2 Mandalorian tokens." `player` is his controller as he died.
      if (causedByCombatDamage) return null;
      const game028 = GetGame();
      if (game028) {
        CreateMandalorianToken(game028.currentGameState, player, game028.gameLog, "ASH_028");
        CreateMandalorianToken(game028.currentGameState, player, game028.gameLog, "ASH_028");
      }
      return null;
    }
    case "ASH_038": // Purrgil Ultra — When Defeated half of "When Played/When Defeated".
      return buildPurrgilUltraOffer(player, unit.playId);
    case "JTL_063": // Landing Shuttle — "When Defeated: You may draw a card."
      return {
        type: "ability-option",
        cardId: "JTL_063",
        player,
        helperText: `${CardTitle("JTL_063")}: draw a card?`,
        yesLabel: "Draw",
        noLabel: "Skip",
        onYes: null,
        continuation: null,
      };
    case "ASH_216": { // Mandalorian Scout — "When Defeated: Exhaust a ready friendly resource."
      // Resources are interchangeable, so there is nothing to choose — exhaust the first ready one.
      const game216 = GetGame();
      if (!game216) return null;
      const ready216 = GetPlayer(game216.currentGameState, player).resources.find(r => r.ready);
      if (!ready216) return null;
      ready216.ready = false;
      game216.gameLog.push(`${CardTitle("ASH_216")}: exhausted a friendly resource.`);
      return null;
    }
    case "ASH_254": { // Gallofree Transport — "When Defeated: Give 2 Advantage tokens to a friendly unit."
      // The Transport itself is already out of the arena, so this only sees survivors.
      const friendly254 = GetUnitsForPlayer(player);
      if (friendly254.length === 0) return null;
      return mandatoryTarget("ASH_254", player, friendly254.map(u => u.playId));
    }
    case "SHD_164": { // Rhokai Gunship — "When Defeated: Deal 1 damage to a unit or base."
      return {
        type: "ability-target",
        cardId: "SHD_164",
        player,
        fromPlayIds: AllUnits().map(u => u.playId),
        fromZones: ["Base"],
        continuation: null,
      };
    }
    case "SEC_027": // The Chancellor's Shuttle — "If you control Chancellor Palpatine, you may give an Experience token."
      if (!PlayerControlsCardWithTitle(player, "Chancellor Palpatine") || AllUnits().length === 0) return null;
      return optionalTarget("SEC_027", player, AllUnits().map(u => u.playId), "Give an Experience token to a unit?", { yesLabel: "Give XP" });
    case "SEC_055": // Dhani Pilgrim
      HealBaseForPlayer(GetGame()!.currentGameState, player, 1, GetGame()!.gameLog, "SEC_055");
      return null;
    case "SEC_059":   // Senate Warden
    case "SEC_120": { // Naboo Security Force
      const icon = unit.cardId === "SEC_059" ? "Vigilance" : "Command";
      if (!CanDisclose(player, [icon])) return null;
      return { type: "ability-option", cardId: unit.cardId, player, helperText: `Disclose ${icon} to ${unit.cardId === "SEC_059" ? "give an Experience token" : "give a friendly unit Sentinel"}?`,
        yesLabel: "Disclose", noLabel: "Skip", onYes: { type: "play-from-hand", cardId: unit.cardId, player }, continuation: null } satisfies AbilityOptionPending;
    }
    case "SEC_154": { // Inner Rim Coalition — "You may ready a unit that costs 5 or less."
      const cheap = AllUnits().filter(u => u.playId !== unit.playId && !u.ready && (CardCost(u.cardId) ?? 0) <= 5);
      return cheap.length === 0 ? null : optionalTarget("SEC_154", player, cheap.map(u => u.playId), "Ready a unit that costs 5 or less?", { yesLabel: "Ready" });
    }
    case "SEC_202": { // Rebel Propagandist
      const others = GetUnitsForPlayer(player).filter(u => u.playId !== unit.playId);
      return others.length === 0 ? null : mandatoryTarget("SEC_202", player, others.map(u => u.playId));
    }
    case "SEC_215": { // Emissary's Sheathipede — "Each opponent may ready a resource." Never worse for them, so taken.
      const spent = GetPlayer(GetGame()!.currentGameState, GetOtherPlayer(player)).resources.find(r => !r.ready);
      if (spent) spent.ready = true;
      return null;
    }
    case "SEC_252": // Maarva Andor — an Experience token to each friendly Rebel unit.
      for (const u of GetUnitsForPlayer(player)) {
        if (u.playId !== unit.playId && TraitContains(u.cardId, "Rebel", player, u.playId)) {
          GiveExperienceTokens(GetGame()!.currentGameState, u, 1, GetGame()!.gameLog, player, "SEC_252");
        }
      }
      return null;
    case "SEC_263": { // Assassin Probe — 1 damage to each exhausted enemy ground unit.
      const gs = GetGame()!.currentGameState;
      for (const u of [...GetPlayer(gs, GetOtherPlayer(player)).groundArena].filter(u => !u.ready)) {
        DealDamageToUnit(gs, "SEC_263", u.playId, 1, GetGame()!.gameLog, player);
      }
      return null;
    }
    case "SHD_157": { // Bo-Katan Kryze — draw for each base with 15 or more damage.
      const gs = GetGame()!.currentGameState;
      const count = [gs.player1, gs.player2].filter(p => p.base.damage >= 15).length;
      if (count > 0) DrawCardsForPlayer(gs, GetGame()!.gameLog, player, count);
      return null;
    }
    case "SEC_261": // Inspiring Senator
      GetGame()!.currentGameState.currentEffects.push({ cardId: "SEC_261", duration: "Phase", affectedPlayer: player });
      return null;
    case "TS26_14": { // Yoda — a Clone Trooper with Sentinel for this phase.
      const gs = GetGame()!.currentGameState;
      const clone = CreateCloneTrooper(gs, player, GetGame()!.gameLog, "TS26_14");
      gs.currentEffects.push({ cardId: "TS26_14", duration: "Phase", affectedPlayer: player, targetPlayId: clone.playId });
      return null;
    }
    case "TWI_181": { // Elite P-38 Starfighter
      const units = AllUnits().filter(u => u.playId !== unit.playId);
      return units.length === 0 ? null : optionalTarget("TWI_181", player, units.map(u => u.playId), "Deal 1 damage to a unit?", { yesLabel: "Deal 1" });
    }
    case "SEC_207": // Lightmaker — "Choose an arena. Exhaust each enemy unit in that arena."
      return { type: "choose-one", cardId: "SEC_207", player, options: [{ id: "Ground", label: "Ground" }, { id: "Space", label: "Space" }], continuation: null };
    case "SEC_035": { // Darth Sion — "If this unit had 7 or more power, return him to his owner's hand."
      const gs = GetGame()!.currentGameState;
      if (!gs.currentEffects.some(e => e.cardId === "SEC_035_mighty" && e.targetPlayId === unit.playId)) return null;
      const owner = GetPlayer(gs, unit.owner as PlayerId);
      const i = owner.discard.findIndex(c => c.playId === unit.playId);
      if (i !== -1) {
        const [card] = owner.discard.splice(i, 1);
        owner.hand.push({ cardId: card.cardId });
        GetGame()!.gameLog.push(`${CardTitle("SEC_035")}: returned to hand.`);
      }
      return null;
    }
    case "SEC_136": { // Arihnda Pryce
      const others = GetUnitsForPlayer(player).filter(u => u.playId !== unit.playId);
      return others.length === 0 ? null : optionalTarget("SEC_136", player, others.map(u => u.playId),
        "Defeat another friendly unit to deal 4 damage to each enemy base?", { yesLabel: "Defeat" });
    }
    case "TWI_146": // Steela Gerrera
      return { type: "ability-option", cardId: "TWI_146", player, helperText: "Deal 2 damage to your base to search for a Tactic card?",
        yesLabel: "Search", noLabel: "Skip", onYes: null, continuation: null } satisfies AbilityOptionPending;
    case "LOF_207": { // Loth-Cat — "When Played/When Defeated: You may exhaust a ground unit."
      const ground = AllGroundUnits().filter(u => u.playId !== unit.playId);
      return ground.length === 0 ? null : optionalTarget("LOF_207", player, ground.map(u => u.playId),
        "Exhaust a ground unit?", { yesLabel: "Exhaust" });
    }
    case "SOR_108": { // Vanguard Infantry — "When Defeated: You may give an Experience token to a unit."
      const units108 = AllUnits();
      if (units108.length === 0) return null;
      return optionalTarget("SOR_108", player, units108.map(u => u.playId),
        "Give an Experience token to a unit?");
    }
    case "IC27_072": // reprint of LOF_095
    case "LOF_095": { // Lor San Tekka — "When Defeated: You may give an Experience token to a UNIQUE
                      // unit." SOR_108's ability with a narrower target list; same resolver.
      const unique095 = AllUnits().filter(u => CardIsUnique(u.cardId));
      if (unique095.length === 0) return null;
      return optionalTarget("LOF_095", player, unique095.map(u => u.playId),
        "Give an Experience token to a unique unit?");
    }
    case "SOR_226": { // Admiral Motti — "When Defeated: You may ready a [Villainy] unit."
      const villainyUnits = UnitsWithAspect("Villainy");
      if (villainyUnits.length === 0) return null;
      return optionalTarget("SOR_226", player, villainyUnits.map(u => u.playId),
        "Ready a [Villainy] unit?");
    }
    case "TWI_229": { // Battle Droid Escort — "When Defeated: Create a Battle Droid token."
      const game229 = GetGame();
      if (!game229) return null;
      CreateBattleDroid(game229.currentGameState, player, game229.gameLog, "TWI_229");
      return null;
    }
    case "SEC_221": { // Unruly Astromech — "When Defeated: Exhaust an enemy unit."
      const enemies221 = GetUnitsForPlayer(player === 1 ? 2 : 1);
      if (enemies221.length === 0) return null;
      return mandatoryTarget("SEC_221", player, enemies221.map(u => u.playId));
    }
    case "ASH_043": { // Corona Four — "When Defeated: You may defeat a non-leader unit with 0 power."
      const zeroPower043 = AllUnits().filter(u => !IsLeaderUnit(u) && Unit.FromInterface(u).CurrentPower() === 0);
      if (zeroPower043.length === 0) return null;
      return optionalTarget("ASH_043_wd", player, zeroPower043.map(u => u.playId),
        "Defeat a non-leader unit with 0 power?", { yesLabel: "Defeat" });
    }
    case "TWI_032": { // Wartime Trade Official — "When Defeated: Create a Battle Droid token."
      const game032 = GetGame();
      if (!game032) return null;
      CreateBattleDroid(game032.currentGameState, player, game032.gameLog, "TWI_032");
      return null;
    }
    case "TWI_131": { // OOM-Series Officer — "When Defeated: Deal 2 damage to a base." No
                      // controller is named, so either base is a legal target.
      return mandatoryTarget("TWI_131", player, ["player1.base", "player2.base"]);
    }
    case "TWI_079": { // Confederate Courier — "When Defeated: Create a Battle Droid token."
      const game079 = GetGame();
      if (!game079) return null;
      CreateBattleDroid(game079.currentGameState, player, game079.gameLog, "TWI_079");
      return null;
    }
    case "SOR_060": { // Distant Patroller — When Defeated: You may give a Shield token to a [Vigilance] unit.
      const vigilanceUnits = UnitsWithAspect("Vigilance");
      if (vigilanceUnits.length === 0) return null;
      return optionalTarget("SOR_060", player, vigilanceUnits.map(u => u.playId),
        "Give a Shield token to a [Vigilance] unit?",
        { yesLabel: "Give Shield" });
    }
    case "SOR_134": { // Ruthless Raider — When Defeated: Deal 2 to enemy base + 2 to an enemy unit.
      const game134 = GetGame();
      if (!game134) return null;
      const gs134 = game134.currentGameState;
      const oppState134 = player === 1 ? gs134.player2 : gs134.player1;
      const enemyUnits134 = [...oppState134.groundArena, ...oppState134.spaceArena];
      if (enemyUnits134.length === 0) {
        // No enemy unit to hit — apply the base damage here (the ability-target resolution won't run).
        const oppPlayer134: PlayerId = player === 1 ? 2 : 1;
        DealDamageToBase(gs134, oppPlayer134, 2);
        game134.gameLog.push(`${CardTitle("SOR_134")}: dealt 2 damage to opponent's base.`);
        return null;
      }
      // Base + unit damage are applied together when the ability-target resolves (applyAbilityEffect).
      return mandatoryTarget("SOR_134", player, enemyUnits134.map(u => u.playId));
    }
    case "SHD_115": { // Cobb Vanth — "When Defeated: Search the top 10 cards of your deck for a unit
                      // that costs 2 or less and discard it. For this phase, you may play that card
                      // from your discard pile for free." "Your" is his controller.
      return searchDeck("SHD_115", player, 10, "discard", {
        filter: { type: "Unit", maxCost: 2 },
        maxChoices: 1,
        freePlayFromDiscard: true,
      });
    }
    case "SOR_031": { // Inferno Four — When Defeated: Look at top 2, put any on bottom, rest on top.
      const gs031 = GetGameState();
      const deck031 = player === 1 ? gs031.player1.deck : gs031.player2.deck;
      if (deck031.length === 0) return null;
      const count031 = Math.min(2, deck031.length);
      const top031 = deck031.slice(-count031);
      const topCards031 = top031.map((c, i) => ({ tempId: `${i}`, cardId: c.cardId }));
      const eligible031 = topCards031.map(c => ({ ...c, cost: 0 }));
      return {
        type: "deck-search",
        cardId: "SOR_031",
        player,
        topCards: topCards031,
        eligibleChoices: eligible031,
        action: "scry",
        continuation: null,
      } satisfies DeckSearchPending;
    }
    case "ASH_116": { // Ant Droid — When Defeated: Draw a card.
      const game116 = GetGame();
      if (!game116) return null;
      DrawCardForPlayer(game116.currentGameState, game116.gameLog, player);
      game116.gameLog.push(`${CardTitle("ASH_116")}: drew a card.`);
      return null;
    }
    case "LAW_057": // Benthic "Two Tubes" — "When Defeated: Deal 1 damage to a base."
      return mandatoryTarget("LAW_057_defeated", player, ["player1.base", "player2.base"]);
    case "LAW_058": { // Honor-Bound Partisan — "When Defeated: The next unit you play this phase
                      // costs 1 resource less." Read by honorBoundPartisanDiscount, consumed in
                      // completePlayCard by the next unit played.
      const game058 = GetGame();
      if (!game058) return null;
      const gs058 = game058.currentGameState;
      if (!gs058.currentEffects.some(e => e.cardId === "LAW_058" && e.affectedPlayer === player)) {
        gs058.currentEffects.push({ cardId: "LAW_058", duration: "Phase", affectedPlayer: player });
      }
      game058.gameLog.push(`${CardTitle("LAW_058")}: the next unit you play this phase costs 1 resource less.`);
      return null;
    }
    case "IC27_149": { // The Invisible Hand — When Defeated half of "the next card you play this
                       // phase costs 9 less"; the When Played half is in when-played-trigger.ts.
      const game149 = GetGame();
      if (game149) ArmInvisibleHandDiscount(game149.currentGameState, player, game149.gameLog);
      return null;
    }
    case "HMW_202": { // Inferno Squad — When Defeated half of "You may deal 1 damage to a unit and
                      // give a Weakness token to it"; the When Played half is in when-played.ts.
      const units202 = AllUnits();
      if (units202.length === 0) return null;
      return optionalTarget("HMW_202", player, units202.map(u => u.playId),
        "Deal 1 damage to a unit and give it a Weakness token?", { yesLabel: "Deal 1 + Weakness" });
    }
    case "IC27_024": // Grand Admiral Thrawn — the When Defeated third of his Experience + Sentinel.
      return buildThrawnExperience(player, unit.playId);
    case "IC27_099": { // Eighth Brother — "When Defeated: You may ready an Imperial unit." Any
                       // player's; only exhausted ones are offered, as readying a ready unit is moot.
      const exhausted099 = AllUnits().filter(u =>
        !u.ready && TraitContains(u.cardId, "Imperial", u.controller, u.playId));
      if (exhausted099.length === 0) return null;
      return optionalTarget("IC27_099", player, exhausted099.map(u => u.playId),
        "Ready an Imperial unit?", { yesLabel: "Ready" });
    }
    case "LOF_129": { // Acolyte of the Beyond — "On Attack/When Defeated: The Force is with you."
      const game129 = GetGame();
      if (game129) CreateForceToken(player, game129.gameLog, "LOF_129");
      return null;
    }
    case "LOF_059": { // Nightsister Warrior — When Defeated: Draw a card.
      const game059 = GetGame();
      if (!game059) return null;
      DrawCardForPlayer(game059.currentGameState, game059.gameLog, player);
      game059.gameLog.push(`${CardTitle("LOF_059")}: drew a card.`);
      return null;
    }
    case "ASH_097": { // Moff Gideon (Remnant Commander) — When Defeated: You may return a
                      // non-unique Imperial unit from your discard pile to your hand.
      const game097 = GetGame();
      if (!game097) return null;
      const discard097 = GetPlayer(game097.currentGameState, player).discard;
      const eligible097 = discard097.filter(c =>
        CardType(c.cardId) === "Unit"
        && TraitContains(c.cardId, "Imperial", player)
        && !CardIsUnique(c.cardId),
      );
      if (eligible097.length === 0) return null;
      return {
        type: "ability-option",
        cardId: "ASH_097",
        player,
        helperText: "Return a non-unique Imperial unit from your discard pile to your hand?",
        yesLabel: "Return",
        noLabel: "Skip",
        onYes: {
          type: "return-from-discard",
          cardId: "ASH_097",
          player,
          maxCount: 1,
          eligiblePlayIds: eligible097.map(c => c.playId),
          continuation: null,
        },
        continuation: null,
      };
    }
    case "SOR_163": { // Star Wing Scout — When Defeated: If you have the initiative, draw 2 cards.
      if (InitiativePlayer() !== player) return null;
      const game163 = GetGame();
      if (!game163) return null;
      DrawCardsForPlayer(game163.currentGameState, game163.gameLog, player, 2);
      game163.gameLog.push(`${CardTitle("SOR_163")}: drew 2 cards.`);
      return null;
    }
    case "SOR_045": { // Yoda — When Defeated: Choose any number of players. They each draw a card.
      const game045 = GetGame();
      if (!game045) return null;
      return {
        type: "ability-option",
        cardId: unit.cardId,
        player,
        helperText: "You draw a card?",
        yesLabel: "Draw",
        noLabel: "Skip",
        onYes: null,
        continuation: {
          type: "ability-option",
          cardId: "SOR_045_opp",
          player,
          helperText: "Opponent draws a card?",
          yesLabel: "Draw",
          noLabel: "Skip",
          onYes: null,
          continuation: null,
        },
      };
    }
    case "SOR_049": { // Obi-Wan Kenobi — When Defeated: Give 2 XP to another friendly unit. If Force, draw a card.
      const friendlies049 = GetUnitsForPlayer(player).filter(u => u.playId !== unit.playId);
      if (friendlies049.length === 0) return null;
      return mandatoryTarget(unit.cardId, player, friendlies049.map(u => u.playId));
    }
    default:
      return null;
  }
}
