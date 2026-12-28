import { LiveBaseUpgrades } from "@/server/engine/named-cards";
import { HealUnit } from "@/server/engine/core-functions";
import type { GameState, PlayerState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import type { PendingResolution } from "@/server/engine/pending-resolution";
import { CardArena, CardTitle } from "@/server/engine/card-db/generated";
import { QueueOwnDrawReaction, AfterNonCombatUnitDamage, DealDamageToBase, DefeatResource, DrawCardForPlayer, QueueWhenDiscardedTrigger, ReadyUnit, DealDamageToUnit } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";
import { RecordEnteredPlay, CreateCreditToken } from "@/server/engine/token-helpers";

function ps(gs: GameState, player: PlayerId): PlayerState {
  return player === 1 ? gs.player1 : gs.player2;
}

/**
 * Units with "When the regroup phase starts: Deal N damage to this unit."
 *
 * A data table rather than a case per card — the engine previously had only a LEADER-specific
 * regroup-start hook (SHD_015 below), so this is the unit-level equivalent. An upgrade that
 * grants the ability to its host is handled separately (see REGROUP_START_BASE_DAMAGE_UPGRADES).
 */
const REGROUP_START_SELF_DAMAGE: Record<string, number> = {
  JTL_198: 1, // Fireball — An Explosion With Wings
};

/**
 * Upgrades granting "When the regroup phase starts: Deal N damage to your base" to the unit
 * they are attached to. The damage lands on the ATTACHED UNIT'S CONTROLLER's base, which is not
 * necessarily the upgrade's owner — Shadow of Stygeon Prime is played onto an ENEMY unit.
 */
const REGROUP_START_BASE_DAMAGE_UPGRADES: Record<string, number> = {
  LAW_077: 2, // Shadow of Stygeon Prime
};

/**
 * FORTIFY upgrades attached to a BASE that grant it a "When the regroup phase starts" ability.
 *
 * A third table rather than a reuse of the two above: those walk units and units' upgrades, and
 * nothing previously walked base upgrades at all. "This base" is the base the upgrade is on, so
 * both halves land on that base's controller.
 */
const REGROUP_START_BASE_UPGRADES: Record<string, { draw: number; selfDamage: number }> = {
  HMW_070: { draw: 1, selfDamage: 2 }, // Dark Sanctum
};

/** Fires every "when the regroup phase starts" ability granted to a base by a Fortify upgrade. */
function resolveRegroupStartBaseAbilities(gs: GameState, log: string[]): void {
  for (const player of [1, 2] as PlayerId[]) {
    for (const upg of LiveBaseUpgrades(gs, player)) {
      const rule = REGROUP_START_BASE_UPGRADES[upg.cardId];
      if (!rule) continue;
      for (let i = 0; i < rule.draw; i++) DrawCardForPlayer(gs, log, player);
      if (rule.selfDamage > 0) {
        DealDamageToBase(gs, player, rule.selfDamage);
        log.push(`${CardTitle(upg.cardId)}: dealt ${rule.selfDamage} damage to Player ${player}'s base.`);
      }
    }
  }
}

/**
 * Fires every unit-scoped "when the regroup phase starts" ability, before the draw. A unit that
 * kills itself here is swept by the start-of-regroup step that follows, before the draw.
 */
/**
 * SEC_195 Arrest — "At the start of the regroup phase, its owner rescues it."
 *
 * Releases every captive a BASE is holding. Arrest is the only way a base takes one, so
 * "release them all" and "release the one Arrest took" are the same thing; a future base-capture
 * card that holds indefinitely would need its own marker.
 *
 * A rescued unit returns to its OWNER's arena exhausted, the same terms as a captor unit leaving
 * play, and its controller is reset so a stale take-control value cannot survive the rescue.
 */
function releaseBaseCaptives(gs: GameState, log: string[]): void {
  for (const player of [1, 2] as PlayerId[]) {
    const base = ps(gs, player).base;
    const held = base.captives ?? [];
    if (held.length === 0) continue;
    for (const captive of held) {
      const arena = (CardArena(captive.cardId) ?? "Ground") as "Ground" | "Space";
      const rescued = { ...captive, controller: captive.owner, ready: false };
      const ownerState = ps(gs, captive.owner);
      if (arena === "Ground") ownerState.groundArena.push(rescued);
      else ownerState.spaceArena.push(rescued);
      RecordEnteredPlay(gs, {
        fromPlayer: captive.owner,
        cardId: captive.cardId,
        playId: captive.playId,
        reason: "returned-to-play",
      }, log);
      log.push(`${CardTitle(captive.cardId)} was rescued from Player ${player}'s base and returned to Player ${captive.owner}'s arena exhausted.`);
    }
    base.captives = [];
  }
}

function resolveRegroupStartUnitAbilities(gs: GameState, log: string[]): void {
  for (const player of [1, 2] as PlayerId[]) {
    const p = ps(gs, player);
    for (const unit of [...p.groundArena, ...p.spaceArena]) {
      const selfDamage = REGROUP_START_SELF_DAMAGE[unit.cardId];
      if (selfDamage) {
        unit.damage += selfDamage;
        AfterNonCombatUnitDamage(gs, unit, selfDamage);
        log.push(`${CardTitle(unit.cardId)}: took ${selfDamage} damage as the regroup phase started.`);
      }
      // TWI_067 The Zillo Beast — "When the regroup phase starts: Heal 5 damage from this unit."
      if (unit.cardId === "TWI_067" && !Unit.FromInterface(unit).LostAbilities()) HealUnit(gs, unit, 5);
      // LAW_071 The Max Rebo Band — "When the regroup phase starts: Create a Credit token."
      if (unit.cardId === "LAW_071" && !Unit.FromInterface(unit).LostAbilities()) {
        CreateCreditToken(gs, unit.controller as PlayerId, log, "LAW_071");
      }
      for (const upg of unit.upgrades) {
        const baseDamage = REGROUP_START_BASE_DAMAGE_UPGRADES[upg.cardId];
        if (!baseDamage) continue;
        // The attached unit's controller takes it — the upgrade is typically on an ENEMY unit.
        DealDamageToBase(gs, unit.controller as PlayerId, baseDamage);
        log.push(`${CardTitle(upg.cardId)}: dealt ${baseDamage} damage to Player ${unit.controller}'s base.`);
      }
    }
  }
  // No sweep here: the dispatcher's start-of-regroup step (ResolveStartOfRegroup) sweeps right
  // after, through the real defeat path, against each unit's CURRENT HP. A local sweep on printed +
  // upgrade HP ignored auras and lasting effects (it discarded a unit kept alive by an aura) and
  // skipped When Defeated, token set-aside and leader handling.
}

/**
 * The start-of-regroup abilities that need the dispatcher: the units whose "At the start of the
 * regroup phase, defeat it" came due (defeated through the real defeat path — When Defeated
 * abilities, upgrades leaving play) and triggered "When the regroup phase starts" abilities such as
 * HMW_004's. Returns whatever those still need the players to decide.
 */
export type ResolveStartOfRegroup = (delayedDefeatPlayIds: string[]) => PendingResolution | null;

/**
 * Starts the regroup phase: everything that happens "when the regroup phase starts", then the draw.
 * When a start-of-regroup ability leaves a decision open, the draw WAITS — the phase stays
 * "RegroupDraw" and the returned pending is answered first; the dispatcher calls
 * finishRegroupDraw once nothing is left open. Drawing first would let empty-deck damage change
 * what those abilities see (HMW_004 counts a base's remaining HP).
 */
export function executeRegroupDraw(
  gs: GameState,
  log: string[],
  resolveStart: ResolveStartOfRegroup,
): PendingResolution | null {
  releaseBaseCaptives(gs, log);
  resolveRegroupStartUnitAbilities(gs, log);
  resolveRegroupStartBaseAbilities(gs, log);

  // SHD_015 Doctor Aphra (leader): "When the regroup phase starts: Discard a card from your deck."
  // Only the undeployed leader side carries this; the deployed side has different abilities.
  for (const player of [1, 2] as PlayerId[]) {
    const p = ps(gs, player);
    if (p.leader.cardId === "SHD_015" && !p.leader.deployed && p.deck.length > 0) {
      const card = p.deck.pop()!;
      const discardPlayId = String(gs.nextPlayId++);
      p.discard.unshift({
        cardId: card.cardId,
        playId: discardPlayId,
        owner: player,
        controller: player,
        turnDiscarded: gs.currentRound,
        discardEffect: "",
      });
      QueueWhenDiscardedTrigger(gs, player, card.cardId, discardPlayId, "Deck");
      log.push(`${CardTitle("SHD_015")}: discarded ${CardTitle(card.cardId)} from the deck.`);
    }
  }

  // Revert "UntilStartOfRegroup" effects before drawing (e.g. Change of Heart).
  const delayedDefeats: string[] = [];
  const revertEffects = gs.currentEffects.filter(e => e.duration === "UntilStartOfRegroup");
  for (const eff of revertEffects) {
    // TS26_12 Sundari Palace — "defeat that many friendly resources at the start of the regroup
    // phase". Carries a count rather than a targetPlayId, so it is handled before the guard below.
    if (eff.cardId === "TS26_12") {
      const debtor = eff.affectedPlayer === 1 ? gs.player1 : gs.player2;
      let owed = eff.value ?? 0;
      // Defeat from the back so the resources readied by the Epic Action are the ones paid back.
      while (owed > 0 && debtor.resources.length > 0) {
        const last = debtor.resources[debtor.resources.length - 1];
        DefeatResource(gs, eff.affectedPlayer as PlayerId, last.playId, log, "TS26_12");
        owed -= 1;
      }
      continue;
    }

    // HMW_054 Seismic Detonation — "deal 3 damage to each ENEMY unit in that arena", enemy being
    // relative to the player who played it. Carries the arena in its id and no targetPlayId, so
    // like Sundari Palace it is handled before the guard below.
    if (eff.cardId.startsWith("HMW_054|")) {
      const arena054 = eff.cardId.endsWith("Space") ? "spaceArena" : "groundArena";
      const victimPlayer = eff.affectedPlayer === 1 ? 2 : 1;
      const victims054 = [...(victimPlayer === 1 ? gs.player1 : gs.player2)[arena054]];
      for (const victim of victims054) {
        DealDamageToUnit(gs, "HMW_054", victim.playId, 3, log);
      }
      if (victims054.length > 0) {
        log.push(`${CardTitle("HMW_054")}: dealt 3 damage to ${victims054.length} enemy unit(s) in the ${arena054 === "spaceArena" ? "Space" : "Ground"} arena.`);
      }
      continue;
    }

    if (!eff.targetPlayId) continue;

    if (eff.cardId === "SOR_219" || eff.cardId === "TWI_189" || eff.cardId === "SHD_226" || eff.cardId === "HMW_204") {
      // Sneak Attack (SOR_219) / Unnatural Life (TWI_189) / Unrefusable Offer (SHD_226) /
      // Nightbrother (HMW_204): "at the start of the regroup phase, defeat it". Collected here and
      // defeated together below. A unit that already left play has a fresh playId if it came back,
      // so a stale marker simply finds nothing.
      delayedDefeats.push(eff.targetPlayId);
      continue;
    }

    const ownerPlayer = eff.affectedPlayer;
    const ownerState = ownerPlayer === 1 ? gs.player1 : gs.player2;
    outer: for (const pState of [gs.player1, gs.player2]) {
      for (const zone of ["groundArena", "spaceArena"] as const) {
        const idx = pState[zone].findIndex(u => u.playId === eff.targetPlayId);
        if (idx !== -1) {
          const [unit] = pState[zone].splice(idx, 1);
          unit.controller = ownerPlayer;
          ownerState[zone].push(unit);
          log.push(`${CardTitle(unit.cardId)} returned to Player ${ownerPlayer}'s control (Change of Heart expired).`);
          break outer;
        }
      }
    }
  }
  gs.currentEffects = gs.currentEffects.filter(e => e.duration !== "UntilStartOfRegroup");
  const startPending = resolveStart(delayedDefeats);
  if (startPending) return startPending;
  finishRegroupDraw(gs, log);
  return null;
}

/**
 * IC27_038 Admiral Holdo — "Draw 1 more card during the regroup phase." One extra card per Holdo
 * in play with her abilities; an extra card the deck can't give costs 3 base damage like any other.
 */
function extraRegroupDraws(p: PlayerState): number {
  return [...p.groundArena, ...p.spaceArena]
    .filter(u => u.cardId === "IC27_038" && !Unit.FromInterface(u).LostAbilities())
    .length;
}

/** The regroup draw step: 2 cards each (3 base damage per card an empty deck can't give). */
export function finishRegroupDraw(gs: GameState, log: string[]): void {
  for (const player of [1, 2] as PlayerId[]) {
    const p = ps(gs, player);
    const toDraw = 2 + extraRegroupDraws(p);
    const drawn = Math.min(toDraw, p.deck.length);
    for (let i = 0; i < drawn; i++) {
      const card = p.deck.pop()!;
      p.hand.push(card);
    }
    const penalty = (toDraw - drawn) * 3;
    if (drawn > 0) {
      log.push(`Player ${player} drew ${drawn} card(s).`);
      QueueOwnDrawReaction(gs, player); // ASH_169 Axe Woves
    }
    if (penalty > 0) {
      DealDamageToBase(gs, player, penalty); // ASH_070 At Attin Safety Droid
      log.push(`Player ${player} drew from an empty deck: ${penalty} damage to base.`);
    }
  }
  gs.gamePhase = "RegroupResource";
  gs.activePlayer = gs.initiativePlayer;
  gs.roundState.regroupResourcedPlayers = [];
  log.push("Regroup phase: draw step complete. Players may now resource a card.");
}

function executeRegroupReady(gs: GameState, log: string[]): void {
  // Ready all units in all arenas for both players (unless prevented by a Round-scoped effect)
  for (const player of [1, 2] as PlayerId[]) {
    const p = ps(gs, player);
    // IC27_148 Count Dooku — "Each opponent can't ready more than 1 ground unit and 1 space unit
    // during the regroup phase." The most powerful of each arena is the one readied.
    const limited = ps(gs, player === 1 ? 2 : 1).groundArena.some(u => u.cardId === "IC27_148" && !Unit.FromInterface(u).LostAbilities());
    for (const arena of [p.groundArena, p.spaceArena]) {
      const candidates = limited
        ? [...arena].sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower())
        : arena;
      for (const unit of candidates) {
        // JTL_182 Rampart — "doesn't ready during the regroup phase unless its power is 4 or more."
        if (unit.cardId === "JTL_182" && !Unit.FromInterface(unit).LostAbilities() && Unit.FromInterface(unit).CurrentPower() < 4) continue;
        const wasExhausted = !unit.ready;
        if (ReadyUnit(gs, unit) && wasExhausted && limited) break;
      }
    }
    p.leader.ready = true;
    for (const resource of p.resources) {
      resource.ready = true;
    }
  }

  // CR 5.1.e — end of the regroup phase: "for this round" effects, and any "for this phase" effect
  // created DURING regroup (the action phase's own expired when it ended — see startRegroupPhase).
  gs.currentEffects = gs.currentEffects.filter(
    e => e.duration !== "Phase" && e.duration !== "Round"
  );

  gs.currentRound++;
  gs.initiativeClaimed = false;
  gs.activePlayer = gs.initiativePlayer;
  gs.roundState = {
    cardsPlayedThisPhase: [],
    cardsPlayedThisRound: [],
    cardsEnteredPlayThisPhase: [],
    cardsLeftPlayThisPhase: [],
    unitsAttackedThisPhase: [],
    baseDamagedThisPhase: [],
    unitsDamagedBaseThisPhase: [],
    unitsDamagedThisPhase: [],
    tokenUpgradesGivenThisPhase: [],
    cardsDrawnThisPhase: { 1: 0, 2: 0 },
    cardsDiscardedThisPhase: [],
    discardPlayGrants: [],
    lastActionWasPass: false,
    regroupResourcedPlayers: [],
    forceUsedThisPhase: 0,
  };
  gs.gamePhase = "ActionPhase";
  log.push(`Regroup phase complete. Round ${gs.currentRound} begins.`);
}

function advanceRegroupResource(gs: GameState, log: string[]): void {
  if (gs.roundState.regroupResourcedPlayers.length === 1) {
    gs.activePlayer = gs.activePlayer === 1 ? 2 : 1;
    log.push(`Regroup phase: resource step — waiting for Player ${gs.activePlayer}.`);
  } else if (gs.roundState.regroupResourcedPlayers.length === 2) {
    executeRegroupReady(gs, log);
  }
}

export function tryRegroupResource(
  gs: GameState,
  log: string[],
  fromPlayer: PlayerId,
  handIndex: number,
): string | null {
  if (gs.gamePhase !== "RegroupResource")
    return "Cannot resource: not in RegroupResource phase.";
  if (fromPlayer !== gs.activePlayer)
    return "Cannot resource: it is not your turn.";
  const p = ps(gs, fromPlayer);
  if (!Number.isInteger(handIndex) || handIndex < 0 || handIndex >= p.hand.length)
    return `Cannot resource: hand index ${handIndex} is out of range.`;

  const [card] = p.hand.splice(handIndex, 1);
  p.resources.push({
    cardId: card.cardId,
    playId: String(gs.nextPlayId++),
    owner: fromPlayer,
    controller: fromPlayer,
    ready: false,
    stolen: false,
  });
  log.push(`Player ${fromPlayer} resourced a card.`);
  gs.roundState.regroupResourcedPlayers.push(fromPlayer);
  advanceRegroupResource(gs, log);
  return null;
}

export function tryPassResource(
  gs: GameState,
  log: string[],
  fromPlayer: PlayerId,
): string | null {
  if (gs.gamePhase !== "RegroupResource")
    return "Cannot pass resource: not in RegroupResource phase.";
  if (fromPlayer !== gs.activePlayer)
    return "Cannot pass resource: it is not your turn.";

  log.push(`Player ${fromPlayer} passed the resource step.`);
  gs.roundState.regroupResourcedPlayers.push(fromPlayer);
  advanceRegroupResource(gs, log);
  return null;
}
