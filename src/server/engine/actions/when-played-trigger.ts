import { NameBlanked } from "@/server/engine/named-cards";
import { SmuggleCost } from "@/server/engine/card-db/keyword-dictionaries.ts/smuggle";
import { DefeatResource } from "@/server/engine/core-functions";
import { UnitArenaOf } from "@/server/engine/core-functions";
import { CreateForceToken, GetGame } from "@/server/engine/core-functions";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { CardTitle, CardIsUnique, CardAspects, CardTraits } from "@/server/engine/card-db/generated";
import type { TriggerEntry } from "@/lib/engine/trigger-types";
import type { GameState } from "@/lib/engine/game";
import { BaseHasTrait, ExhaustUnitByAbility, LOF_211_UNATTACKABLE, LeaderSideTraits, DealDamageToBase, DealDamageToUnit, HealBaseForPlayer, DiscardRandomCardFromHand, DrawCardForPlayer, DrawCardsForPlayer, ResourceTopCardOfDeck, GetUnitsForPlayer, PlayerHasUnitWithAspectInPlay, ReadyUnit, UnitWasDefeatedThisPhase, GetUnitByPlayId, TraitContains, HealUnit, GiveStatModForPhase, GivePowerMod, WhenPlayedLostWithWhenDefeated, UpgradesYouControl, FriendlyUnitsEnteredPlayThisPhase, PreventBaseHealingThisPhase, PlayerControlsCardWithTitle, UnitRemainingHp as UnitRemainingHpOf } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";
import { ArmInvisibleHandDiscount } from "@/server/engine/card-playability";
import { HasShielded } from "@/server/engine/card-db/keyword-dictionaries.ts/shielded";
import { GiveTokenUpgrade, CreateCreditToken, CreateSpy, CreateTieFighter, CreateBattleDroid, CreateCloneTrooper, CreateMandalorianToken, GiveAdvantageTokens, CreateXWing, GiveExperienceTokens, CreateBeast } from "@/server/engine/token-helpers";
import { CountBounties } from "@/server/engine/card-db/keyword-dictionaries.ts/bounty";

/**
 * Cards whose When Played does something without asking the player anything — i.e. the
 * cases handled by resolveWhenPlayedTrigger below. Keep the two in sync.
 *
 * Used to tell "this When Played auto-resolves" apart from "this When Played can't do
 * anything right now", since resolveWhenPlayed() returns null for both. Without that
 * distinction, a unit whose When Played fizzles (e.g. LOF_048 Itinerant Warrior with no
 * Force token) would still be bagged next to its Shielded trigger, and the player would be
 * asked to order a trigger that does nothing.
 */
const WHEN_PLAYED_AUTO_EFFECT_CARDS = new Set([
  "LAW_083", // Broken Horn — draw if you have fewer cards in hand; resource if fewer resources
  "TWI_252", // Aggrieved Parliamentarian — the opponent's discard pile goes under their deck
  "ASH_178", "ASH_071",
  "IBH_019", "IBH_041", "SEC_191", "LAW_262", "LAW_161", "TS26_41",
  "HMW_111", // Invasion Lander — each other friendly unit +2/+2 this phase
  "SHD_066", // Cargo Juggernaut — conditional base heal
  "SOR_039", "SOR_111", "TWI_107", "LOF_194", "TWI_208", "SHD_160", "JTL_082", "TWI_229", "SOR_134", "SEC_082",
  "SEC_083", "SOR_190", "SOR_191", "SOR_037", "SOR_068", "SOR_148", "TWI_112",
  "SHD_197", "ASH_218", "ASH_112", "ASH_124", "ASH_149", "ASH_179", "ASH_251",
  "ASH_237", "ASH_248", "SEC_119", "JTL_087", "HMW_121", "ASH_079", "ASH_111", "ASH_064", "TWI_144", "TWI_097", "TWI_084", "TWI_137", "TWI_160", "ASH_065", "ASH_221",
  "IBH_031", "IBH_072", "JTL_067",
  "JTL_099", "JTL_117",
  "JTL_135", "JTL_158", "JTL_248",
  // IC27 reprints of SOR_039, TWI_137, IBH_031, IBH_072, JTL_248, JTL_135 and LOF_194.
  "IC27_027", "IC27_108", "IC27_164", "IC27_028", "IC27_190", "IC27_100", "IC27_156", "JTL_070",
  "IC27_149", // The Invisible Hand — next card costs 9 less
  "SEC_101", // Queen Amidala — create 2 Spy tokens
  "IC27_045", // Qi'ra (Survivor) — 2 Experience tokens on herself
  "IC27_109", // Supreme Leader Snoke (Darkness Rising) — 4 to each other unit; resolved in dispatch-listener
  "IC27_116", // Black One (Draw Fire, Twice) — draw a card
  "IC27_163", // Bo-Katan Kryze (Right Place, Right Time) — each enemy unit –7/–0 this phase
  "IC27_029", // Chimaera — Experience per upgrade, then heal per friendly upgrade
  "HMW_080", // Fambaa Shield Team — Shield each unshielded friendly ground unit
  "SOR_160", // Wolffe — bases can't be healed this phase
  "JTL_090", // Executor — 3 TIE Fighter tokens
  "JTL_098", // Snap Wexley (as a unit) — the next Resistance card this phase costs 1 less
  "JTL_252", // Tantive IV — an X-Wing token
  "LOF_121", // The Purrgil King — draw per friendly unit with 7+ remaining HP
  "LOF_209", // Tusken Tracker — enemy units lose Hidden for this phase
  "LOF_211", // Dooku — friendly Hidden units can't be attacked for this phase
  "SEC_033", // Sly Moore (Witness to Power) — enemy units get –2/–0 attacking a base
  "TS26_55", // Jedi General — a Clone Trooper with Experience per Republic leader
  "TWI_033", // Calculating MagnaGuard — gains Sentinel for this phase
  "TWI_145", // Jesse — an opponent creates 2 Battle Droid tokens
  "SHD_140", // Trandoshan Hunters — Experience token if an enemy unit has a Bounty
  "SHD_249", // Wookiee Warrior — draw if you control another Wookiee unit
  "SHD_113", // Privateer Crew — 3 Experience tokens (played using Smuggle only)
  "SHD_148", // Cassian Andor (Rebellions Are Built On Hope) — ready (played using Smuggle only)
  "SHD_158", // Wild Rancor — 2 damage to each other ground unit; resolved in dispatch-listener
  "TS26_36", // Tribunal — each other unit –2/–2 this phase; resolved in dispatch-listener
  "SHD_161", // Stolen Landspeeder — an opponent takes control of it; resolved in dispatch-listener
  "SOR_184", // Fett's Firespray — ready itself if you control Boba Fett or Jango Fett
  "LOF_193", // Youngling Padawan — create the Force token
  "SEC_035", "TWI_067", "TWI_234",
  "SEC_240", "TWI_059", "TWI_060", "TS26_14", "TS26_16", "TS26_19",
  "LAW_109", "LAW_231", "LAW_232", "SEC_055", "SEC_089", "SEC_097", "SEC_102",
  "HMW_103", // Disposable B1 — draw if another friendly unit entered play this phase
  "LAW_052", // The Mandalorian (Let's See the Puck) — draw a card
  "LAW_158", // Khetanna — the next Underworld unit this phase costs 1 less
  "LAW_076", // Vult Skerris's Defender — Shield itself if you discarded from hand/deck this phase
  "HMW_144", // Howler Pack — create a Beast token
  "HMW_228", // Lakeside Shaaks — ready a friendly resource
  "HMW_262", // Mylaya Rider — Beast token + heal 2 from your base
  "HMW_247", // Surveillance Cruiser — draw if an opponent controls an Endor/Kashyyyk/Naboo/Tatooine base
  "HMW_152", // Babwa Venomor — an opponent creates a Beast token
  "LAW_055", // Chopper (Spectre Three) — 1 Experience token, or 2 with a Cunning/Vigilance friend
  "LAW_147", // Jaunty Light Freighter — Experience per different friendly aspect
  "HMW_189", // Neebray Manta — draw 3 cards
  "HMW_123", // King Grakchawwaa — resource + ready a card per other friendly Wookiee
  "LAW_134", // Bib Fortuna (Die Wanna Wanga?) — Credit token with another Underworld unit
  "IC27_155", // Han Solo (Gamblin' Man) — the random discard when there is no deck to search
  "SHD_114", // Scanning Officer
  "TS26_23", // Assault Lander LAAT — 2 Clone Troopers
  "HMW_180", // Stormchaser — draw if a Disaster card is in your discard pile (the reveal offer is a prompt)
]);

export function WhenPlayedHasAutoEffect(cardId: string): boolean {
  return WHEN_PLAYED_AUTO_EFFECT_CARDS.has(cardId);
}

/**
 * Resolves a single when-played trigger entry against the current game state.
 *
 * These are no-input auto-resolving effects. Cards that require target
 * selection for their when-played ability still go through the
 * ability-target / ability-option PendingResolution flow instead.
 */
export function resolveWhenPlayedTrigger(
  trigger: TriggerEntry,
  gs: GameState,
  log: string[],
): void {
  const player = trigger.fromPlayer === 1 ? gs.player1 : gs.player2;
  const otherPlayer = trigger.fromPlayer === 1 ? gs.player2 : gs.player1;
  if (WhenPlayedLostWithWhenDefeated(trigger.cardId)) return; // IC27_172 Razor Crest
  if (NameBlanked(gs, trigger.cardId, trigger.fromPlayer)) return; // SEC_046
  switch (trigger.cardId) {
    case "HMW_111": { // Invasion Lander — "When Played: Give each OTHER friendly unit +2/+2 for
                      // this phase." Automatic, so it lives HERE rather than in resolveWhenPlayed,
                      // which runs twice for a unit and would hand out +4/+4.
      const others111 = [...player.groundArena, ...player.spaceArena]
        .filter(x => x.playId !== trigger.playId);
      for (const ally of others111) {
        GiveStatModForPhase("HMW_111", Unit.FromInterface(ally), 2, log);
      }
      if (others111.length > 0) {
        log.push(`${CardTitle("HMW_111")}: gave +2/+2 to ${others111.length} other friendly unit(s) this phase.`);
      }
      break;
    }
    case "SHD_114": { // Scanning Officer — reveal 3 enemy resources; Smuggle ones are defeated and replaced.
      const foe = trigger.fromPlayer === 1 ? 2 : 1;
      const revealed = [...otherPlayer.resources].sort(() => Math.random() - 0.5).slice(0, 3);
      log.push(`${CardTitle("SHD_114")}: revealed ${revealed.map(r => CardTitle(r.cardId)).join(", ")}.`);
      const smugglers = revealed.filter(r => SmuggleCost(r.cardId) >= 0);
      for (const r of smugglers) {
        DefeatResource(gs, foe, r.playId, log, "SHD_114");
        ResourceTopCardOfDeck(gs, foe, log, "SHD_114");
      }
      break;
    }
    case "TS26_23": // Assault Lander LAAT — "When Played: Create 2 Clone Trooper tokens."
      for (let i = 0; i < 2; i++) CreateCloneTrooper(gs, trigger.fromPlayer, log, "TS26_23");
      break;
    case "JTL_090": // Executor — "When Played: Create 3 TIE Fighter tokens."
      for (let i = 0; i < 3; i++) CreateTieFighter(gs, trigger.fromPlayer, log, "JTL_090");
      break;
    case "JTL_098": // Snap Wexley — "When played as a unit: The next Resistance card you play this phase costs 1 less."
      gs.currentEffects.push({ cardId: "JTL_098_next_resistance", duration: "Phase", affectedPlayer: trigger.fromPlayer });
      break;
    case "JTL_252": // Tantive IV — "When Played: Create an X-Wing token."
      CreateXWing(gs, trigger.fromPlayer, log, "JTL_252");
      break;
    case "LOF_121": { // The Purrgil King — "When Played: Draw a card for each friendly unit with 7 or more remaining HP."
      const big121 = [...player.groundArena, ...player.spaceArena].filter(u => UnitRemainingHpOf(u) >= 7).length;
      for (let i = 0; i < big121; i++) DrawCardForPlayer(gs, log, trigger.fromPlayer);
      break;
    }
    case "LOF_209": // Tusken Tracker — "When Played: Each enemy unit loses Hidden for this phase."
      for (const foe of GetUnitsForPlayer(trigger.fromPlayer === 1 ? 2 : 1)) {
        gs.currentEffects.push({ cardId: "LOF_209", duration: "Phase", affectedPlayer: foe.controller, targetPlayId: foe.playId });
      }
      break;
    case "LOF_211": // Dooku (It Is Too Late) — "When Played: Each friendly unit with Hidden can't be attacked for this phase."
      for (const u of GetUnitsForPlayer(trigger.fromPlayer)) {
        if (HasHidden(u.cardId, u.playId, trigger.fromPlayer)) {
          gs.currentEffects.push({ cardId: LOF_211_UNATTACKABLE, duration: "Phase", affectedPlayer: trigger.fromPlayer, targetPlayId: u.playId });
        }
      }
      break;
    case "SEC_033": // Sly Moore (Witness to Power) — "For this phase, each enemy unit gets –2/–0 while it's attacking a base."
      gs.currentEffects.push({ cardId: "SEC_033", duration: "Phase", affectedPlayer: trigger.fromPlayer });
      log.push(`${CardTitle("SEC_033")}: enemy units get –2/–0 while attacking a base this phase.`);
      break;
    case "TS26_55": { // Jedi General — "For each Republic leader you control (as a leader or unit), create a Clone
                      // Trooper token and give an Experience token to it."
      const leader55 = trigger.fromPlayer === 1 ? gs.player1.leader : gs.player2.leader;
      if (LeaderSideTraits(leader55.cardId, leader55.flipped === true).includes("Republic")) {
        const clone55 = CreateCloneTrooper(gs, trigger.fromPlayer, log, "TS26_55");
        GiveExperienceTokens(gs, clone55, 1, log, trigger.fromPlayer, "TS26_55");
      }
      break;
    }
    case "TWI_033": // Calculating MagnaGuard — "When Played: This unit gains Sentinel for this phase."
      if (trigger.playId) gs.currentEffects.push({ cardId: "TWI_033", duration: "Phase", affectedPlayer: trigger.fromPlayer, targetPlayId: trigger.playId });
      break;
    case "TWI_145": // Jesse — "When Played: An opponent creates 2 Battle Droid tokens."
      CreateBattleDroid(gs, trigger.fromPlayer === 1 ? 2 : 1, log, "TWI_145");
      CreateBattleDroid(gs, trigger.fromPlayer === 1 ? 2 : 1, log, "TWI_145");
      break;
    case "SHD_140": { // Trandoshan Hunters — "When Played: If an enemy unit has a Bounty, give an
                      // Experience token to this unit."
      const self140 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      const bountied140 = [...otherPlayer.groundArena, ...otherPlayer.spaceArena]
        .some(u => CountBounties(u.cardId, u.playId, u.controller) > 0);
      if (self140 && bountied140) GiveExperienceTokens(gs, self140, 1, log, trigger.fromPlayer, "SHD_140");
      break;
    }
    case "LAW_158": // Khetanna (Upon the Dune Sea) — "When Played/On Attack: The next Underworld unit you play this phase costs 1 less."
      gs.currentEffects.push({ cardId: "LAW_158_next_underworld", duration: "Phase", affectedPlayer: trigger.fromPlayer });
      log.push(`${CardTitle("LAW_158")}: the next Underworld unit you play this phase costs 1 less.`);
      break;
    case "LAW_052": // The Mandalorian (Let's See the Puck) — "When Played: Draw a card." The draw is itself a draw
                    // during the action phase, so his own Shield trigger fires off it.
      DrawCardForPlayer(gs, log, trigger.fromPlayer);
      break;
    case "LAW_076": { // Vult Skerris's Defender — "When Played: If you discarded a card from your hand or deck
                      // this phase, give a Shield token to this unit."
      const self076 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      if (self076 && gs.roundState.cardsDiscardedThisPhase.some(e => e.player === trigger.fromPlayer)) {
        GiveTokenUpgrade(gs, self076, "SOR_T02", trigger.fromPlayer);
        log.push(`${CardTitle("LAW_076")}: gave a Shield token to itself.`);
      }
      break;
    }
    case "SHD_249": // Wookiee Warrior — "When Played: If you control another Wookiee unit, draw a card."
      if ([...player.groundArena, ...player.spaceArena].some(u => u.playId !== trigger.playId
        && TraitContains(u.cardId, "Wookiee", trigger.fromPlayer, u.playId))) DrawCardForPlayer(gs, log, trigger.fromPlayer);
      break;
    case "HMW_247": // Surveillance Cruiser — "When Played: If an opponent controls an Endor, Kashyyyk,
                    // Naboo, or Tatooine base, draw a card." The OPPONENT's base is the one read; a
                    // matching base of your own does nothing.
      if (["Endor", "Kashyyyk", "Naboo", "Tatooine"].some(t => BaseHasTrait(trigger.fromPlayer === 1 ? 2 : 1, t))) {
        DrawCardForPlayer(gs, log, trigger.fromPlayer);
      }
      break;
    case "SHD_113": { // Privateer Crew — "When played using Smuggle: Give 3 Experience tokens to this unit."
      const self113 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      if (self113) GiveExperienceTokens(gs, self113, 3, log, trigger.fromPlayer, "SHD_113");
      break;
    }
    case "SHD_148": { // Cassian Andor — "When played using Smuggle: Ready this unit."
      const self148 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      if (self148) ReadyUnit(gs, self148);
      break;
    }
    case "SOR_184": { // Fett's Firespray — "When Played: If you control Boba Fett or Jango Fett (as a
                      // leader or unit), ready this unit." By title, so any printing counts.
      if (!PlayerControlsCardWithTitle(trigger.fromPlayer, "Boba Fett") && !PlayerControlsCardWithTitle(trigger.fromPlayer, "Jango Fett")) break;
      const self184 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      if (self184 && ReadyUnit(gs, self184)) log.push(`${CardTitle("SOR_184")}: readied itself.`);
      break;
    }
    case "SOR_160": // Wolffe — "When Played: Bases can't be healed for this phase."
      PreventBaseHealingThisPhase(gs, trigger.fromPlayer, log);
      break;
    case "HMW_103": // Disposable B1 — "If another friendly unit entered play this phase (including
                    // leader and token units), draw a card." The ledger already holds the B1 itself.
      if (FriendlyUnitsEnteredPlayThisPhase(trigger.fromPlayer).some(id => id !== trigger.playId)) {
        DrawCardForPlayer(gs, log, trigger.fromPlayer);
      }
      break;
    case "HMW_262": // Mylaya Rider — "When Played: Create a Beast token and heal 2 damage from your base."
      CreateBeast(gs, trigger.fromPlayer, log, "HMW_262");
      HealBaseForPlayer(gs, trigger.fromPlayer, 2, log, "HMW_262");
      break;
    case "HMW_228": { // Lakeside Shaaks — "When Played: Ready a friendly resource." Which one is
                      // immaterial (they are interchangeable), so it resolves without a prompt.
      const res228 = player.resources.find(r => !r.ready);
      if (res228) {
        res228.ready = true;
        log.push(`${CardTitle("HMW_228")}: readied a resource.`);
      }
      break;
    }
    case "HMW_152": // Babwa Venomor — "When Played: An opponent creates a Beast token."
      CreateBeast(gs, trigger.fromPlayer === 1 ? 2 : 1, log, "HMW_152");
      break;
    case "LAW_055": { // Chopper (Spectre Three) — "Give an Experience token to this unit. If you control a
                      // Cunning or Vigilance unit, give 2 Experience tokens to him instead." Chopper is
                      // Command/Aggression/Heroism himself, so he never satisfies his own condition.
      const self055 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : undefined;
      if (!self055) break;
      const hasCunningOrVigilance055 = [...player.groundArena, ...player.spaceArena]
        .some(u => CardAspects(u.cardId).some(a => a === "Cunning" || a === "Vigilance"));
      GiveExperienceTokens(gs, self055, hasCunningOrVigilance055 ? 2 : 1, log, trigger.fromPlayer, "LAW_055");
      break;
    }
    case "LAW_147": { // Jaunty Light Freighter — an Experience token for each DIFFERENT aspect among
                      // the units you control (itself included — it is already in play).
      const self147 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : undefined;
      if (!self147) break;
      const aspects147 = new Set<string>();
      for (const u of [...player.groundArena, ...player.spaceArena]) for (const a of CardAspects(u.cardId)) aspects147.add(a);
      GiveExperienceTokens(gs, self147, aspects147.size, log, trigger.fromPlayer, "LAW_147");
      break;
    }
    case "IC27_155": // Han Solo (Gamblin' Man) — "…then discard a random card from your hand." With cards in the
                     // deck, the search prompt carries the discard (see the deck-search handler); with none
                     // there is no search, but the discard still follows.
      if (player.deck.length === 0) DiscardRandomCardFromHand(gs, trigger.fromPlayer, log, "IC27_155");
      break;
    case "HMW_189": // Neebray Manta — "When Played: Draw 3 cards." One draw event, not three.
      DrawCardsForPlayer(gs, log, trigger.fromPlayer, 3);
      break;
    case "HMW_123": { // King Grakchawwaa — "For each other friendly Wookiee unit, resource the top card of
                      // your deck. Ready each card resourced this way." Counted before any card moves.
      const wookiees123 = [...player.groundArena, ...player.spaceArena]
        .filter(u => u.playId !== trigger.playId && TraitContains(u.cardId, "Wookiee", trigger.fromPlayer, u.playId)).length;
      for (let i = 0; i < wookiees123; i++) {
        if (!ResourceTopCardOfDeck(gs, trigger.fromPlayer, log, "HMW_123", { ready: true })) break; // deck ran out
      }
      break;
    }
    case "LAW_134": { // Bib Fortuna (Die Wanna Wanga?) — "If you control another Underworld unit, create a Credit token."
      const other134 = [...player.groundArena, ...player.spaceArena]
        .some(u => u.playId !== trigger.playId && TraitContains(u.cardId, "Underworld", trigger.fromPlayer, u.playId));
      if (other134) CreateCreditToken(gs, trigger.fromPlayer, log, "LAW_134");
      break;
    }
    case "HMW_180": // Stormchaser — "…if there's a Disaster card in your discard pile, draw a card." The
                    // alternative (reveal one from hand) is the prompt in resolveWhenPlayed, offered only
                    // when the discard pile has none, so the two never both fire.
      if (player.discard.some(c => CardTraits(c.cardId).includes("Disaster"))) DrawCardForPlayer(gs, log, trigger.fromPlayer);
      break;
    case "HMW_144": // Howler Pack — "When Played/When Defeated: Create a Beast token."
      CreateBeast(gs, trigger.fromPlayer, log, "HMW_144");
      break;
    case "HMW_080": { // Fambaa Shield Team — "Give a Shield token to each friendly ground unit without
                      // a Shield token on it." Itself included; space and enemy units are not.
      const bare080 = player.groundArena.filter(u => !u.upgrades.some(x => x.cardId === "SOR_T02"));
      for (const u of bare080) GiveTokenUpgrade(gs, u, "SOR_T02", trigger.fromPlayer);
      if (bare080.length > 0) log.push(`${CardTitle("HMW_080")}: gave a Shield token to ${bare080.length} friendly ground unit(s).`);
      break;
    }
    case "IC27_029": { // Chimaera — "Give an Experience token to each friendly unit for each upgrade
                       // on it. Then, heal 1 damage from your base for each friendly upgrade."
                       // Every count is read BEFORE any token goes out, so the new Experience
                       // can't feed its own count; the heal counts after ("Then"), tokens included.
      const counts029 = [...player.groundArena, ...player.spaceArena].map(u => [u, u.upgrades.length] as const);
      for (const [ally, n] of counts029) GiveExperienceTokens(gs, ally, n, log, trigger.fromPlayer, "IC27_029");
      HealBaseForPlayer(gs, trigger.fromPlayer, UpgradesYouControl(gs, trigger.fromPlayer).length, log, "IC27_029");
      break;
    }
    case "IC27_116": // Black One (Draw Fire, Twice) — "When Played/When Defeated: Draw a card."
      DrawCardForPlayer(gs, log, trigger.fromPlayer);
      break;
    case "IC27_163": // Bo-Katan Kryze (Right Place, Right Time) — "When Played: Give each enemy unit
                     // –7/–0 for this phase." Only the units in play now; a later arrival is spared.
      for (const foe of [...otherPlayer.groundArena, ...otherPlayer.spaceArena]) {
        GivePowerMod("IC27_163", foe, -7, "Phase", log);
      }
      break;
    case "JTL_070": { // U-Wing Lander — "When Played: Give 3 Experience tokens to this unit."
      const self070 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : undefined;
      if (self070) {
        for (let i = 0; i < 3; i++) GiveTokenUpgrade(gs, self070, "SOR_T01", trigger.fromPlayer);
        log.push(`${CardTitle("JTL_070")}: gave 3 Experience tokens to itself.`);
      }
      break;
    }
    case "IC27_045": { // Qi'ra (Survivor) — "When Played: Give 2 Experience tokens to this unit."
      const self045 = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : undefined;
      if (self045) {
        GiveTokenUpgrade(gs, self045, "SOR_T01", trigger.fromPlayer);
        GiveTokenUpgrade(gs, self045, "SOR_T01", trigger.fromPlayer);
        log.push(`${CardTitle("IC27_045")}: gave 2 Experience tokens to herself.`);
      }
      break;
    }
    case "IBH_019":
    case "IBH_041": // C-3PO — draw while you control a Cunning unit.
      if ([...player.groundArena, ...player.spaceArena].some(u => CardAspects(u.cardId)?.includes("Cunning"))) {
        DrawCardsForPlayer(gs, log, trigger.fromPlayer, 1);
      }
      break;
    case "LAW_083": { // Broken Horn — "If you have fewer cards in hand than an opponent, draw a card. If you control
                      // fewer resources than an opponent, resource the top card of your deck."
      if (player.hand.length < otherPlayer.hand.length) DrawCardForPlayer(gs, log, trigger.fromPlayer);
      if (player.resources.length < otherPlayer.resources.length) ResourceTopCardOfDeck(gs, trigger.fromPlayer, log, "LAW_083");
      break;
    }
    case "TWI_252": { // Aggrieved Parliamentarian — "Choose an opponent. They shuffle their discard pile and
                      // put it on the bottom of their deck." (Two players: the opponent is the only choice.)
                      // The deck's top is the END of the array, so the bottom is the front.
      const pile252 = otherPlayer.discard.splice(0, otherPlayer.discard.length);
      for (let i = pile252.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pile252[i], pile252[j]] = [pile252[j], pile252[i]];
      }
      otherPlayer.deck.unshift(...pile252.map(c => ({ cardId: c.cardId })));
      log.push(`${CardTitle("TWI_252")}: shuffled the opponent's discard pile (${pile252.length} card(s)) under their deck.`);
      break;
    }
    case "ASH_178": { // Knobby White Ice Spider — an Advantage token per enemy unit.
      const foes = otherPlayer.groundArena.length + otherPlayer.spaceArena.length;
      const spider = GetUnitByPlayId(gs, trigger.playId ?? "");
      if (spider && foes > 0) GiveAdvantageTokens(gs, spider, foes, log, trigger.fromPlayer, "ASH_178");
      break;
    }
    case "ASH_071": // Battered Haulcraft with no enemy space unit: only the damage to itself.
      if (otherPlayer.spaceArena.length === 0 && trigger.playId) {
        DealDamageToUnit(gs, "ASH_071", trigger.playId, 1, log, trigger.fromPlayer);
      }
      break;
    case "SEC_191": // Trade Federation Delegates — 2 Spy tokens.
      CreateSpy(gs, trigger.fromPlayer, log, trigger.cardId);
      CreateSpy(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "LAW_262": // Bank Job Fugitives — a Credit token.
      CreateCreditToken(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "LAW_161": // Partisan U-Wing — a Credit if a friendly unit was defeated this phase.
      if (UnitWasDefeatedThisPhase(trigger.fromPlayer)) CreateCreditToken(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "TS26_41": // Twilight — heal 3 from your base with 5 or more cards in your discard pile.
      if (player.discard.length >= 5) HealBaseForPlayer(gs, trigger.fromPlayer, 3, log, trigger.cardId);
      break;
    case "IC27_027": // reprint of SOR_039
    case "SOR_039": // AT-AT Suppressor — When Played: Exhaust all ground units.
      for (const u of [...player.groundArena, ...otherPlayer.groundArena]) ExhaustUnitByAbility(u, trigger.fromPlayer);
      log.push(`${CardTitle(trigger.cardId)}: all ground units exhausted.`);
      break;
    case "SHD_066": { // Cargo Juggernaut — "If you control another Vigilance unit, heal 4 damage
                      // from your base." Automatic, so it lives HERE: resolveWhenPlayed runs twice
                      // for units and would heal 8.
      const hasOther066 = PlayerHasUnitWithAspectInPlay(trigger.fromPlayer, "Vigilance", true, trigger.playId);
      if (hasOther066) {
        HealBaseForPlayer(gs, trigger.fromPlayer, 4, log, "SHD_066");
      }
      break;
    }
    case "SOR_111": // Patrolling V-Wing — When Played: Draw a card.
    case "TWI_107": // Patrolling V-Wing (TWI reprint)
    case "IC27_156": // reprint of LOF_194
    case "LOF_194": // J-Type Nubian Starship — same When Played
    case "TWI_208": // Favorable Delegate — same When Played
      DrawCardForPlayer(gs, log, trigger.fromPlayer);
      break;
    case "LAW_109": // Tantive IV — "If a friendly unit was defeated this phase, heal 4 from your base."
      if (UnitWasDefeatedThisPhase(trigger.fromPlayer)) HealBaseForPlayer(gs, trigger.fromPlayer, 4, GetGame()?.gameLog ?? [], "LAW_109");
      break;
    case "LAW_231": { // Weequay Pirate — "If no resources were paid to play this unit, give it Experience."
      const marker = gs.currentEffects.findIndex(e => e.cardId === "LAW_231_paid");
      const paid = marker === -1 ? 0 : gs.currentEffects.splice(marker, 1)[0].value ?? 0;
      const self = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      if (paid === 0 && self) GiveExperienceTokens(gs, self, 1, GetGame()?.gameLog ?? [], trigger.fromPlayer, "LAW_231");
      break;
    }
    case "LAW_232": // Champion's KT9 Podracer
      CreateCreditToken(gs, trigger.fromPlayer, GetGame()?.gameLog ?? [], "LAW_232");
      break;
    case "SEC_055": // Dhani Pilgrim
      HealBaseForPlayer(gs, trigger.fromPlayer, 1, GetGame()?.gameLog ?? [], "SEC_055");
      break;
    case "SEC_089": { // PreMor Personnel Carrier — an Experience token per friendly ground unit.
      const self = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      const ground = GetUnitsForPlayer(trigger.fromPlayer).filter(u => UnitArenaOf(gs, u.playId) === "Ground").length;
      if (self && ground > 0) GiveExperienceTokens(gs, self, ground, GetGame()?.gameLog ?? [], trigger.fromPlayer, "SEC_089");
      break;
    }
    case "SEC_097": // Beloved Orator
      CreateSpy(gs, trigger.fromPlayer, GetGame()?.gameLog ?? [], "SEC_097");
      break;
    case "SEC_102": { // Renowned Dignitaries — heal 2 per friendly Official unit.
      const officials = GetUnitsForPlayer(trigger.fromPlayer).filter(u => TraitContains(u.cardId, "Official", trigger.fromPlayer, u.playId)).length;
      HealBaseForPlayer(gs, trigger.fromPlayer, 2 * officials, GetGame()?.gameLog ?? [], "SEC_102");
      break;
    }
    case "SEC_240":   // Hutt Cartel Starfighter
    case "TWI_059": // Royal Guard Attaché — "When Played: Deal 2 damage to this unit."
      DealDamageToUnit(gs, trigger.cardId, trigger.playId, 2, GetGame()?.gameLog ?? [], trigger.fromPlayer);
      break;
    case "TWI_060": // Trade Federation Shuttle
      if (GetUnitsForPlayer(trigger.fromPlayer).some(u => u.damage > 0)) CreateBattleDroid(gs, trigger.fromPlayer, GetGame()?.gameLog ?? [], "TWI_060");
      break;
    case "TS26_14": { // Yoda — a Clone Trooper with Sentinel for this phase.
      const clone = CreateCloneTrooper(gs, trigger.fromPlayer, GetGame()?.gameLog ?? [], "TS26_14");
      gs.currentEffects.push({ cardId: "TS26_14", duration: "Phase", affectedPlayer: trigger.fromPlayer, targetPlayId: clone.playId });
      break;
    }
    case "TS26_16": // King Katuunko — "All units gain Restore 1 for this phase."
      for (const p of [1, 2] as const) gs.currentEffects.push({ cardId: "TS26_16_restore", duration: "Phase", affectedPlayer: p });
      break;
    case "TS26_19": { // Coleman Trebor — 1 to each enemy base, heal 1 per damage actually dealt.
      const foeBase = (trigger.fromPlayer === 1 ? gs.player2 : gs.player1).base;
      const before = foeBase.damage;
      DealDamageToBase(gs, trigger.fromPlayer === 1 ? 2 : 1, 1, trigger.fromPlayer);
      const dealt = foeBase.damage - before;
      if (dealt > 0) HealBaseForPlayer(gs, trigger.fromPlayer, dealt, GetGame()?.gameLog ?? [], "TS26_19");
      break;
    }
    case "SEC_035": { // Darth Sion — an Experience token per enemy unit defeated this phase.
      const fallen = gs.roundState.cardsLeftPlayThisPhase.filter(e => e.fromPlayer !== trigger.fromPlayer
        && (e.reason === "defeated" || e.reason === "token-defeated")).length;
      const self = trigger.playId ? GetUnitByPlayId(gs, trigger.playId) : null;
      if (self && fallen > 0) GiveExperienceTokens(gs, self, fallen, GetGame()?.gameLog ?? [], trigger.fromPlayer, "SEC_035");
      break;
    }
    case "TWI_067": // The Zillo Beast — each enemy ground unit –5/–0.
      for (const u of GetUnitsForPlayer(trigger.fromPlayer === 1 ? 2 : 1).filter(u => UnitArenaOf(gs, u.playId) === "Ground")) {
        GivePowerMod("TWI_067", u, -5, "Phase", GetGame()?.gameLog ?? []);
      }
      break;
    case "TWI_234": // The Invisible Hand — 4 Battle Droids.
      for (let i = 0; i < 4; i++) CreateBattleDroid(gs, trigger.fromPlayer, GetGame()?.gameLog ?? [], "TWI_234");
      break;
    case "LOF_193": // Youngling Padawan — "When Played: The Force is with you."
      CreateForceToken(trigger.fromPlayer, GetGame()?.gameLog ?? [], "LOF_193");
      break;
    case "HMW_121": { // Hijacked AT-ST — "This unit doesn't ready during the next regroup phase."
      if (!trigger.playId) break;
      gs.currentEffects.push({
        cardId: "HMW_121_no_ready",
        duration: "Round",
        affectedPlayer: trigger.fromPlayer,
        targetPlayId: trigger.playId,
      });
      log.push(`${CardTitle("HMW_121")}: won't ready during the next regroup phase.`);
      break;
    }
    case "SHD_160": { // Reckless Gunslinger — When Played: Deal 1 damage to each base.
      const otherPlayer160: 1 | 2 = trigger.fromPlayer === 1 ? 2 : 1;
      DealDamageToBase(gs, trigger.fromPlayer, 1);
      DealDamageToBase(gs, otherPlayer160, 1);
      log.push(`${CardTitle(trigger.cardId)} dealt 1 damage to each base.`);
      break;
    }
    case "JTL_082": // Kijimi Patrollers — When Played: Create a TIE Fighter token.
      CreateTieFighter(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "TWI_229": // Battle Droid Escort — When Played: Create a Battle Droid token.
      CreateBattleDroid(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "TWI_112": // Subjugating Starfighter — When Played: If you have the initiative, create a Battle Droid token.
      if (gs.initiativePlayer === trigger.fromPlayer) {
        CreateBattleDroid(gs, trigger.fromPlayer, log, trigger.cardId);
      }
      break;
    case "ASH_124": // Protectorate Fighter — When Played: if you control a unique unit, create a Mandalorian token.
      if (GetUnitsForPlayer(trigger.fromPlayer).some(u => CardIsUnique(u.cardId))) {
        CreateMandalorianToken(gs, trigger.fromPlayer, log, trigger.cardId);
      }
      break;
    case "ASH_079": // Koska Reeves — When Played: if a friendly unit was defeated this phase,
                    // create a Mandalorian token. Any friendly unit counts, not just a Mandalorian.
      if (UnitWasDefeatedThisPhase(trigger.fromPlayer)) {
        CreateMandalorianToken(gs, trigger.fromPlayer, log, trigger.cardId);
      }
      break;
    case "ASH_064": { // The Armorer (Secrecy is Our Survival) — "Give a Shield token to each
                      // friendly unit with Shielded (including this one)." The filter is the
                      // KEYWORD, so a unit that merely holds a Shield token is not included,
                      // while one that GAINED Shielded from elsewhere is.
      for (const u of GetUnitsForPlayer(trigger.fromPlayer)) {
        if (!HasShielded(u.cardId, u.playId, trigger.fromPlayer)) continue;
        const host = GetUnitByPlayId(gs, u.playId);
        if (!host) continue;
        GiveTokenUpgrade(gs, host, "SOR_T02", trigger.fromPlayer);
        log.push(`${CardTitle(trigger.cardId)}: gave a Shield token to ${CardTitle(host.cardId)}.`);
      }
      break;
    }
    case "ASH_065": { // Home One — "When Played: Heal all damage from each friendly unit."
      for (const u of GetUnitsForPlayer(trigger.fromPlayer)) {
        const unit065 = GetUnitByPlayId(gs, u.playId);
        if (unit065) HealUnit(gs, unit065, unit065.damage);
      }
      log.push(`${CardTitle(trigger.cardId)}: healed all damage from each friendly unit.`);
      break;
    }
    case "ASH_221": { // Helix Starfighter — "If an opponent controls a space unit, give a Shield
                      // token to this unit. Otherwise, give 2 Advantage tokens to this unit."
      const self221 = GetUnitByPlayId(gs, trigger.playId ?? "");
      if (!self221) break;
      const enemySpace = (trigger.fromPlayer === 1 ? gs.player2 : gs.player1).spaceArena.length > 0;
      if (enemySpace) {
        GiveTokenUpgrade(gs, self221, "SOR_T02", trigger.fromPlayer);
        log.push(`${CardTitle(trigger.cardId)}: gave a Shield token to itself.`);
      } else {
        GiveAdvantageTokens(gs, Unit.FromInterface(self221), 2, log, trigger.fromPlayer, trigger.cardId);
      }
      break;
    }
    case "IC27_108": // reprint of TWI_137
    case "TWI_137": { // Savage Opress (Monster) — "If you control FEWER units (including this one)
                      // than an opponent, ready this unit." He is already in play here, so a tie
                      // is not "fewer" and leaves him exhausted.
      const mine137 = GetUnitsForPlayer(trigger.fromPlayer).length;
      const theirs137 = GetUnitsForPlayer(trigger.fromPlayer === 1 ? 2 : 1).length;
      if (mine137 < theirs137) {
        const savage = GetUnitsForPlayer(trigger.fromPlayer).find(u => u.playId === trigger.playId);
        if (savage && ReadyUnit(gs, savage)) {
          log.push(`${CardTitle(trigger.cardId)}: readied himself.`);
        }
      }
      break;
    }
    case "TWI_160": { // Vanguard Droid Bomber — "If you control ANOTHER Separatist unit, deal 2
                      // damage to an enemy base." One opponent, so no choice of base is needed.
      const hasOther160 = GetUnitsForPlayer(trigger.fromPlayer).some(
        u => u.playId !== trigger.playId && TraitContains(u.cardId, "Separatist", trigger.fromPlayer, u.playId),
      );
      if (hasOther160) {
        const victim160 = trigger.fromPlayer === 1 ? 2 : 1;
        DealDamageToBase(gs, victim160, 2, trigger.fromPlayer);
        log.push(`${CardTitle(trigger.cardId)}: dealt 2 damage to player ${victim160}'s base.`);
      }
      break;
    }
    case "TWI_084": // Kraken (Confederate Tactician) — When Played: create 2 Battle Droids.
      CreateBattleDroid(gs, trigger.fromPlayer, log, trigger.cardId);
      CreateBattleDroid(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "TWI_144": // Batch Brothers — When Played: create a Clone Trooper token.
      CreateCloneTrooper(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "TWI_097": // Captain Rex (Lead by Example) — When Played: create 2 Clone Troopers.
      CreateCloneTrooper(gs, trigger.fromPlayer, log, trigger.cardId);
      CreateCloneTrooper(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "ASH_111": // Children of the Watch — When Played: create 2 Mandalorian tokens.
      CreateMandalorianToken(gs, trigger.fromPlayer, log, trigger.cardId);
      CreateMandalorianToken(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "ASH_149": // Eviscerator — When Played: give 2 Advantage tokens to each other friendly unit.
      for (const u of GetUnitsForPlayer(trigger.fromPlayer).filter(u => u.playId !== trigger.playId)) {
        GiveAdvantageTokens(gs, u, 2, log, trigger.fromPlayer, trigger.cardId);
      }
      break;
    case "SHD_197": { // L3-37 — no captured card to rescue → the "If you don't" fallback gives it a Shield token.
      const self197 = [...player.groundArena, ...player.spaceArena].find(u => u.playId === trigger.playId);
      if (self197) {
        GiveTokenUpgrade(gs, self197, "SOR_T02", trigger.fromPlayer);
        log.push(`${CardTitle(trigger.cardId)}: no captured card to rescue — gained a Shield token.`);
      }
      break;
    }
    case "ASH_237": // Mouse Droid — When Played: The next Imperial unit you play this phase costs
                    // 1 resource less. Read by imperialNextUnitDiscount, consumed in completePlayCard.
      gs.currentEffects.push({ cardId: "ASH_237", duration: "Phase", affectedPlayer: trigger.fromPlayer });
      log.push(`${CardTitle(trigger.cardId)}: the next Imperial unit you play this phase costs 1 resource less.`);
      break;
    case "IC27_149": // The Invisible Hand — When Played half; the When Defeated half is in when-defeated.ts.
      ArmInvisibleHandDiscount(gs, trigger.fromPlayer, log);
      break;
    case "ASH_248": // Neel — When Played/On Attack: The next unit you play this phase with 1 or less
                    // power enters play ready. Consumed in completePlayCard by the qualifying unit.
      gs.currentEffects.push({ cardId: "ASH_248", duration: "Phase", affectedPlayer: trigger.fromPlayer });
      log.push(`${CardTitle(trigger.cardId)}: the next unit you play this phase with 1 or less power enters play ready.`);
      break;
    case "ASH_251": { // Zealous Soldier — When Played: Give an Advantage token to this unit.
      const self251 = [...player.groundArena, ...player.spaceArena].find(u => u.playId === trigger.playId);
      if (self251) GiveAdvantageTokens(gs, self251, 1, log, trigger.fromPlayer, trigger.cardId);
      break;
    }
    case "ASH_218": { // Ferry Droid — When Played: Give 4 Advantage tokens to this unit.
      const self218 = [...player.groundArena, ...player.spaceArena].find(u => u.playId === trigger.playId);
      if (self218) GiveAdvantageTokens(gs, self218, 4, log, trigger.fromPlayer, trigger.cardId);
      break;
    }
    case "SOR_134": { // Ruthless Raider — When Played with no enemy unit to hit: deal 2 to the enemy base only.
      const otherPlayer134: 1 | 2 = trigger.fromPlayer === 1 ? 2 : 1;
      DealDamageToBase(gs, otherPlayer134, 2);
      log.push(`${CardTitle(trigger.cardId)}: dealt 2 damage to opponent's base.`);
      break;
    }
    case "ASH_179": { // Boba Fett's Rancor — When Played with no enemy ground unit to hit: deal 5 to your own base only.
      DealDamageToBase(gs, trigger.fromPlayer, 5);
      log.push(`${CardTitle(trigger.cardId)}: dealt 5 damage to your base.`);
      break;
    }
    case "SEC_101": // Queen Amidala — When Played: Create 2 Spy tokens.
      for (let i = 0; i < 2; i++) CreateSpy(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "SEC_082": { // Chancellor Palpatine — When Played: If you control a leader unit, create 2 Spy tokens and give those tokens Sentinel for this phase.
      const leader082 = trigger.fromPlayer === 1 ? gs.player1.leader : gs.player2.leader;
      if (!leader082.deployed) break;
      for (let i = 0; i < 2; i++) {
        const spy = CreateSpy(gs, trigger.fromPlayer, log, trigger.cardId);
        gs.currentEffects.push({
          cardId: "SEC_082",
          duration: "Phase",
          affectedPlayer: trigger.fromPlayer,
          targetPlayId: spy.playId,
        });
      }
      break;
    }
    case "SEC_083": { // ISB Shuttle — When Played: If a friendly unit was defeated this phase, create a Spy token.
      const wasDefeated = gs.roundState.cardsLeftPlayThisPhase.some(
        c => c.fromPlayer === trigger.fromPlayer && (c.reason === "defeated" || c.reason === "token-defeated"),
      );
      if (!wasDefeated) break;
      CreateSpy(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    }
    case "SOR_190": { // Lothal Insurgent — If another card was played this phase: each opponent draws a card then discards a random card.
      const playedThisPhase190 = gs.roundState.cardsPlayedThisPhase.filter(c => c.fromPlayer === trigger.fromPlayer);
      if (playedThisPhase190.length <= 1) break; // only this card itself was played
      const opp190 = trigger.fromPlayer === 1 ? 2 : 1;
      DrawCardForPlayer(gs, log, opp190);
      DiscardRandomCardFromHand(gs, opp190, log, trigger.cardId);
      break;
    }
    case "SOR_191": { // Vanguard Ace — For each other card played this phase, give an XP to this unit.
      const pState191 = trigger.fromPlayer === 1 ? gs.player1 : gs.player2;
      const xpCount = gs.roundState.cardsPlayedThisPhase.filter(
        c => c.fromPlayer === trigger.fromPlayer && c.playId !== trigger.playId
      ).length;
      if (xpCount === 0) break;
      const unit191 = [...pState191.spaceArena, ...pState191.groundArena].find(u => u.playId === trigger.playId);
      if (unit191) {
        for (let i = 0; i < xpCount; i++) {
          GiveTokenUpgrade(gs, unit191, "SOR_T01", trigger.fromPlayer);
        }
        log.push(`${CardTitle(trigger.cardId)}: gained ${xpCount} Experience token(s).`);
      }
      break;
    }
    case "JTL_087": { // TIE Ambush Squadron — When Played: Create a TIE Fighter token.
      CreateTieFighter(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    }
    case "SEC_119": { // Crucible — Give an Experience token to each OTHER friendly unit.
      const pState119 = trigger.fromPlayer === 1 ? gs.player1 : gs.player2;
      for (const u of [...pState119.groundArena, ...pState119.spaceArena]) {
        if (u.playId === trigger.playId) continue; // "each OTHER friendly unit"
        GiveTokenUpgrade(gs, u, "SOR_T01", trigger.fromPlayer);
        log.push(`${CardTitle(trigger.cardId)}: gave Experience to ${CardTitle(u.cardId)}.`);
      }
      break;
    }
    case "SOR_037": { // Academy Defense Walker — Give an Experience token to each friendly damaged unit.
      const pState037 = trigger.fromPlayer === 1 ? gs.player1 : gs.player2;
      const friendlyUnits037 = [...pState037.groundArena, ...pState037.spaceArena];
      for (const u of friendlyUnits037) {
        if (u.damage > 0) {
          GiveTokenUpgrade(gs, u, "SOR_T01", trigger.fromPlayer);
          log.push(`${CardTitle(trigger.cardId)}: gave Experience to ${CardTitle(u.cardId)}.`);
        }
      }
      break;
    }
    case "SOR_068": { // Cargo Juggernaut — If you control another Vigilance unit, heal 4 from base.
      if (!PlayerHasUnitWithAspectInPlay(trigger.fromPlayer, "Vigilance", true, trigger.playId)) break;
      HealBaseForPlayer(gs, trigger.fromPlayer, 4, log, trigger.cardId);
      break;
    }
    case "IC27_164": // reprint of IBH_031
    case "IBH_031": { // Millennium Falcon (Bucket of Bolts) — "If your base has more damage on it
                      // than an enemy base, ready this unit." Strictly more: a tie leaves it exhausted.
      if (player.base.damage <= otherPlayer.base.damage) break;
      const self031 = GetUnitByPlayId(gs, trigger.playId ?? "");
      if (self031 && ReadyUnit(gs, self031)) {
        log.push(`${CardTitle(trigger.cardId)}: readied — your base has more damage than the enemy base.`);
      }
      break;
    }
    case "JTL_099":   // Veteran Fleet Officer — "When Played: Create an X-Wing token."
    case "JTL_117":   // General Draven — the When Played half of "When Played/On Attack".
      CreateXWing(gs, trigger.fromPlayer, log, trigger.cardId);
      break;
    case "JTL_067": { // Cloaked StarViper — "When Played: Give 2 Shield tokens to this unit."
      const self067 = GetUnitByPlayId(gs, trigger.playId ?? "");
      if (!self067) break;
      for (let i = 0; i < 2; i++) {
        GiveTokenUpgrade(gs, self067, "SOR_T02", trigger.fromPlayer);
      }
      log.push(`${CardTitle(trigger.cardId)}: gave 2 Shield tokens to itself.`);
      break;
    }
    case "IC27_100": // reprint of JTL_135
    case "JTL_135": { // Special Forces TIE Fighter — "If an opponent controls more space units than
                      // you, ready this unit." The TIE is already in your space arena, so a tie
                      // leaves it exhausted.
      if (otherPlayer.spaceArena.length <= player.spaceArena.length) break;
      const self135 = GetUnitByPlayId(gs, trigger.playId ?? "");
      if (self135 && ReadyUnit(gs, self135)) {
        log.push(`${CardTitle(trigger.cardId)}: readied — an opponent controls more space units.`);
      }
      break;
    }
    case "JTL_158": { // Crackshot V-Wing — "If you control no other Fighter units, deal 1 damage to
                      // this unit." Fighter tokens (TIE Fighter, X-Wing) count.
      const otherFighter158 = GetUnitsForPlayer(trigger.fromPlayer).some(
        u => u.playId !== trigger.playId && TraitContains(u.cardId, "Fighter", trigger.fromPlayer, u.playId),
      );
      if (otherFighter158 || !trigger.playId) break;
      DealDamageToUnit(gs, trigger.cardId, trigger.playId, 1, log, trigger.fromPlayer);
      break;
    }
    case "IC27_190": // reprint of JTL_248
    case "JTL_248": // Dilapidated Ski Speeder — "When Played: Deal 3 damage to this unit." It has
                    // 7 HP, so it survives and no sweep is needed.
      if (trigger.playId) DealDamageToUnit(gs, trigger.cardId, trigger.playId, 3, log, trigger.fromPlayer);
      break;
    case "SOR_148": { // Guerilla Attack Pod — If a base has 15+ damage, ready this unit.
      if (gs.player1.base.damage < 15 && gs.player2.base.damage < 15) break;
      if (!trigger.playId) break;
      const self148 = [...gs.player1.groundArena, ...gs.player2.groundArena,
                       ...gs.player1.spaceArena, ...gs.player2.spaceArena]
        .find(u => u.playId === trigger.playId);
      if (self148 && ReadyUnit(gs, self148)) {
        log.push(`${CardTitle(trigger.cardId)}: readied because a base has 15 or more damage.`);
      }
      break;
    }
    default:
      break;
  }
}
