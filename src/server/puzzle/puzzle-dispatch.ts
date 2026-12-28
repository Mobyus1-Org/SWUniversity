import { UnitImmuneToEnemyDefeat } from "@/server/engine/core-functions";
import { randomUUID } from "crypto";
import { processDispatch } from "@/server/engine/dispatch-listener";
import { attackPromptTargets } from "@/server/engine/attack-targets";
import { decisionOwner } from "@/server/engine/decision-owner";
import { legalMoves } from "@/server/engine/legal-moves";
import { CardCost, CardHp, CardRarity, CardTitle, CardSubtitle } from "@/server/engine/card-db/generated";
import { SetGame, PlayerAssignsOwnIndirectDamage, UnitAssignsOwnIndirectDamage, CardsCanDisclose } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { WhenDefeatedBaseDamage } from "@/server/engine/actions/when-defeated";
import type { EngineContext, PendingResolution } from "@/server/engine/pending-resolution";
import type { GameState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import type { GameDispatch, DispatchResponse } from "@/lib/engine/message-types";
import type { DispatchType, DispatchData } from "@/lib/engine/message-types";

/**
 * Global worst-case auto-responses for Player 2 in puzzle mode.
 *
 * Maps defeated card IDs to the option string P2 should always pick.
 * Add entries here as new cards with when-defeated choices appear in puzzles.
 */
const PUZZLE_AUTO_RESPONSES: Record<string, string> = {
  "SOR_145": "deal_base_damage=1,3", // K-2SO: deal 3 damage to opponent's base
};

/**
 * P2 units whose defeat HELPS P2 — so when they are dividing incoming damage among their own
 * board, finishing one of these off is better than soaking anywhere else.
 *
 * K-2SO's When Defeated hits the solver's base for 3 (see PUZZLE_AUTO_RESPONSES above, which
 * already picks that branch), turning damage aimed at P2 into damage aimed at the solver.
 *
 * Only consulted when P2 assigns damage aimed at THEMSELVES. With the assign-override (Devastator
 * / Targeting Computer) the damage is aimed at the solver, and killing the solver's copy would
 * fire its trigger at P2's own base — the exact opposite of what this is for.
 */
const P2_WANTS_DEFEATED = new Set<string>([
  "SOR_145", // K-2SO (Cassian's Counterpart)
]);

const RARITY_RANK: Record<string, number> = {
  Common: 0,
  Special: 1,
  Uncommon: 2,
  Rare: 3,
  Legendary: 4,
};

/**
 * Which card P2 gives up when something forces them to discard: the cheapest one, breaking
 * ties toward the least rare, then toward the earliest hand position. Keeping their best card
 * is the worst case for the solving player, and — unlike a random pick — it makes a puzzle
 * replay identically every time, which the solver and the authored solutions depend on.
 */
function pickDiscardIndex(hand: { cardId: string }[]): number {
  let best = 0;
  for (let i = 1; i < hand.length; i++) {
    const costDelta = CardCost(hand[i].cardId) - CardCost(hand[best].cardId);
    if (costDelta < 0) { best = i; continue; }
    if (costDelta > 0) continue;

    const rarityRank = (cardId: string) => RARITY_RANK[CardRarity(cardId)] ?? 0;
    if (rarityRank(hand[i].cardId) < rarityRank(hand[best].cardId)) best = i;
  }
  return best;
}

/**
 * When an opponent (P2) effect makes them choose one of the solver's (P1) units — e.g. Raddus's
 * (JTL_104) When Defeated dealing damage — pick the target that is worst for the solver, and
 * deterministically so the puzzle replays identically:
 *
 *   1. Prefer READY units over exhausted ones. A ready unit still gets to attack this turn, so
 *      knocking it out (or degrading it) costs the solver more than hitting an already-tapped unit.
 *   2. (`preferUnguardedArena` only) Prefer a unit in an arena where P2 has NO Sentinel. A P2
 *      Sentinel already forces the solver's units in that arena to swing into it, so the units P2
 *      cannot otherwise answer — the ones in the unguarded arena — are the ones worth degrading.
 *   3. Among the preferred set, take the highest CURRENT power (buffs/upgrades/debuffs included).
 *   4. If no unit is ready, fall back to the highest-power exhausted unit — even if some exhausted
 *      unit outpowers every ready one, the ready units are still chosen first (step 1 wins).
 *   5. Ties break toward the earliest `fromPlayIds` position, which mirrors arena order.
 *
 * `fromPlayIds` may legitimately name units on BOTH sides (Karis targets "a unit"); anything that
 * is not a P1 unit in play is skipped, so P2 never turns one of these effects on itself.
 *
 * Returns null if none of `fromPlayIds` resolves to a P1 unit in play.
 */
function pickOpponentTargetAmongMyUnits(
  fromPlayIds: string[],
  gameState: GameState,
  opts: { preferUnguardedArena?: boolean } = {},
): string | null {
  const space = new Set(gameState.player1.spaceArena.map(u => u.playId));
  const myUnits = [...gameState.player1.spaceArena, ...gameState.player1.groundArena];
  const byPlayId = new Map(myUnits.map(u => [u.playId, u]));

  // Sentinel is a property of P2's board, not of the candidate, so compute it once per arena.
  const p2Guards = (arena: { cardId: string; playId: string }[]) =>
    arena.some(u => HasSentinel(u.cardId, u.playId, 2));
  const guardedSpace = opts.preferUnguardedArena && p2Guards(gameState.player2.spaceArena);
  const guardedGround = opts.preferUnguardedArena && p2Guards(gameState.player2.groundArena);

  let best: { playId: string; ready: boolean; unguarded: boolean; power: number } | null = null;
  for (const playId of fromPlayIds) {
    const raw = byPlayId.get(playId);
    if (!raw) continue;
    const ready = !!raw.ready;
    const unguarded = !(space.has(playId) ? guardedSpace : guardedGround);
    const power = Unit.FromInterface(raw).CurrentPower();
    if (
      best === null ||
      // A ready unit always beats an exhausted one, regardless of power (step 1 wins step 4).
      (ready && !best.ready) ||
      // Within the same readiness tier, an unguarded arena wins before power is consulted.
      (ready === best.ready && unguarded && !best.unguarded) ||
      // Same readiness and same guard status: higher current power wins; ties keep the earlier entry.
      (ready === best.ready && unguarded === best.unguarded && power > best.power)
    ) {
      best = { playId, ready, unguarded, power };
    }
  }
  return best ? best.playId : null;
}

/** Does P1 have any unit the opponent could point an effect at? */
function solverHasAnyUnit(gameState: GameState): boolean {
  return gameState.player1.spaceArena.length > 0 || gameState.player1.groundArena.length > 0;
}

/**
 * When an ability makes P2 choose one of their OWN units, pick the answer that is worst for the
 * solver — and deterministically, so a puzzle replays identically.
 *
 *   "give-up"  — the unit P2 surrenders (Thrawn's capture). Losing a blocker hurts them, so they
 *                hand over the cheapest unit that isn't holding the line, i.e. the cheapest
 *                non-Sentinel. If every unit has Sentinel one must still go: the most damaged
 *                (least remaining HP), keeping the healthiest blockers up.
 *   "soak"     — the unit P2 feeds to incoming damage (Cad Bane's ping). They spend a unit that
 *                isn't a blocker and can absorb it, i.e. the non-Sentinel with the MOST remaining
 *                HP, so the damage is wasted.
 *   "save"     — the unit P2 keeps out of a wipe (Rhydonium Detonation's "may return a unit"). They
 *                save the one that cost them most, whatever it does; ties go to the earliest.
 *
 * Sentinel is evaluated live (it is often conditional), and ties break toward the earliest
 * `fromPlayIds` entry, which mirrors arena order.
 */
function pickOpponentOwnUnit(
  fromPlayIds: string[],
  gameState: GameState,
  mode: "give-up" | "soak" | "save" | "dodge-defeat",
): string | null {
  // An enemy card is about to defeat the pick: a unit it can't defeat costs P2 nothing. Otherwise give one up.
  if (mode === "dodge-defeat") {
    const immune = [...gameState.player2.spaceArena, ...gameState.player2.groundArena]
      .find(u => fromPlayIds.includes(u.playId) && UnitImmuneToEnemyDefeat(Unit.FromInterface(u)));
    return immune ? immune.playId : pickOpponentOwnUnit(fromPlayIds, gameState, "give-up");
  }
  const theirUnits = [...gameState.player2.spaceArena, ...gameState.player2.groundArena];
  const byPlayId = new Map(theirUnits.map(u => [u.playId, u]));

  type Candidate = { playId: string; sentinel: boolean; cost: number; remainingHp: number };
  const candidates: Candidate[] = [];
  for (const playId of fromPlayIds) {
    const raw = byPlayId.get(playId);
    if (!raw) continue;
    const unit = Unit.FromInterface(raw);
    candidates.push({
      playId,
      sentinel: HasSentinel(raw.cardId, raw.playId, 2),
      cost: CardCost(raw.cardId) ?? 0,
      remainingHp: unit.CurrentHP(),
    });
  }
  if (candidates.length === 0) return null;

  // Saving a unit is about its value, not its role: Sentinel or not, the priciest one goes to hand.
  if (mode === "save") {
    let saved = candidates[0];
    for (const c of candidates.slice(1)) if (c.cost > saved.cost) saved = c;
    return saved.playId;
  }

  // Non-Sentinel units are preferred in both modes; only fall back to Sentinels if that is all
  // they have.
  const nonSentinel = candidates.filter(c => !c.sentinel);
  const pool = nonSentinel.length > 0 ? nonSentinel : candidates;

  let best = pool[0];
  for (const c of pool.slice(1)) {
    if (mode === "soak") {
      if (c.remainingHp > best.remainingHp) best = c;
      continue;
    }
    // "give-up": cheapest first; among Sentinel-only pools cost is meaningless, so the
    // least-remaining-HP rule from the card's guidance decides.
    if (nonSentinel.length > 0) {
      if (c.cost < best.cost) best = c;
    } else if (c.remainingHp < best.remainingHp) {
      best = c;
    }
  }
  return best.playId;
}

/**
 * Whether the damage a P2 damage-prevention offer is about (SEC_101 Queen Amidala, ASH_062 The
 * Mandalorian) would defeat the covered unit. P2 only pays a prevention cost to save a unit; damage
 * it survives is simply taken.
 *
 * Ability damage carries its amount on the offer. Combat offers are made before the attack, with
 * the attack to resume as the continuation, so the amount is the other combatant's power. A Shield
 * on the covered unit already absorbs the hit, so it is never lethal.
 */
function preventedDamageIsLethal(
  pending: { sourcePlayId?: string; amount?: number; continuation?: PendingResolution | null },
  gameState: GameState,
): boolean {
  const all = [...gameState.player1.groundArena, ...gameState.player1.spaceArena,
    ...gameState.player2.groundArena, ...gameState.player2.spaceArena];
  const covered = all.find(u => u.playId === pending.sourcePlayId);
  if (!covered) return false;
  if (covered.upgrades.some(u => u.cardId === "SOR_T02")) return false;

  let amount = pending.amount;
  const attack = pending.continuation;
  if (amount === undefined && attack?.type === "resolve-attack" && attack.target.type === "unit") {
    const attacker = all.find(u => u.playId === attack.attackerPlayId);
    const defender = all.find(u => u.playId === (attack.target as { playId: string }).playId);
    if (!attacker || !defender) return false;
    amount = covered.playId === defender.playId
      ? Unit.FromInterface(attacker).CurrentPower(true)
      : Unit.FromInterface(defender).CurrentPower(false, true);
  }
  return (amount ?? 0) >= Unit.FromInterface(covered).CurrentHP();
}

/**
 * Which of P2's units Queen Amidala (SEC_101) defeats to prevent lethal damage to herself, per QA:
 * a non-Sentinel first, then the least remaining HP, then the least power, then the lowest cost.
 * Ties keep the earliest `fromPlayIds` entry (arena order), so a puzzle replays identically.
 */
function pickAmidalaSacrifice(fromPlayIds: string[], gameState: GameState): string | null {
  const theirUnits = [...gameState.player2.groundArena, ...gameState.player2.spaceArena];
  const ranked = fromPlayIds
    .map(playId => theirUnits.find(u => u.playId === playId))
    .filter((u): u is NonNullable<typeof u> => !!u)
    .map(u => {
      const unit = Unit.FromInterface(u);
      return {
        playId: u.playId,
        key: [HasSentinel(u.cardId, u.playId, 2) ? 1 : 0, unit.CurrentHP(), unit.CurrentPower(), CardCost(u.cardId) ?? 0],
      };
    });
  if (ranked.length === 0) return null;
  let best = ranked[0];
  for (const c of ranked.slice(1)) {
    const i = c.key.findIndex((v, k) => v !== best.key[k]);
    if (i !== -1 && c.key[i] < best.key[i]) best = c;
  }
  return best.playId;
}

/** How to say "no" to a prompt: every optional one accepts this. */
function declineAnswer(pending: PendingResolution): Exclude<AutoResponse, typeof NOTHING_TO_DO> {
  return pending.type === "ability-option"
    ? { dispatchType: "choose-option", dispatchData: { option: "No" } }
    : { dispatchType: "choose-target", dispatchData: { targetPlayIds: [] } };
}

/** A CPU turn that keeps the turn (an extra action) ends the phase by passing again; this is only a backstop. */
const MAX_CPU_TURNS = 10;

/**
 * Player 2's turn, when the solver's action leaves it to them: pass, or, when the rules offer no
 * pass, the move they are forced into. Returns null when it isn't Player 2's turn to act.
 *
 * Adds no undo step: undoing returns to the solver's own last action, never to the middle of the
 * opponent's turn.
 */
function takeCpuTurn(context: EngineContext): { response: DispatchResponse; context: EngineContext } | null {
  const gs = context.game.currentGameState;
  if (gs.activePlayer !== 2 || gs.gamePhase !== "ActionPhase") return null;
  const moves = legalMoves(gs, 2);
  const move = moves.find(m => m.dispatchType === "pass-action") ?? moves[0];
  if (!move) return null;
  const result = processDispatch(
    { dispatchId: randomUUID(), dispatchType: move.dispatchType, dispatchData: move.dispatchData, fromPlayer: 2 },
    context,
  );
  if (result.response.invalidAction) return null;
  return {
    response: result.response,
    context: { ...result.context, game: { ...result.context.game, gameStateHistory: context.game.gameStateHistory } },
  };
}

/**
 * Puzzle-mode dispatch wrapper.
 *
 * Calls processDispatch normally, then automatically resolves any Player 2
 * pending decisions using the global PUZZLE_AUTO_RESPONSES map, and takes
 * Player 2's turns. This lets puzzles define worst-case opponent behaviour
 * without any human input.
 *
 * Never used in real games — only /api/puzzle/dispatch and puzzle tests call this.
 */
export function processPuzzleDispatch(
  dispatch: GameDispatch,
  context: EngineContext,
): { response: DispatchResponse; context: EngineContext } {
  let result = processDispatch(dispatch, context);
  // A refused dispatch changed nothing, so it is nobody else's turn to move either.
  if (result.response.invalidAction) return result;

  let cpuTurns = 0;
  while (true) {
    const pending = result.context.pending;
    if (!pending) {
      const turn = cpuTurns++ < MAX_CPU_TURNS ? takeCpuTurn(result.context) : null;
      if (!turn) break;
      result = turn;
      continue;
    }

    // resolveAutoOption may consult live unit stats (e.g. CurrentPower, which reads leaders and
    // current effects off the ambient game). processDispatch clears that ambient context on return,
    // so restore it here before we inspect the just-produced state.
    SetGame(result.context.game);
    const resolved = resolveAutoOption(pending, result.context.game.currentGameState);
    // "Nothing to do" is answered by declining: a prompt left open would be the solver's to stare at.
    const auto = resolved === NOTHING_TO_DO ? declineAnswer(pending) : resolved;
    if (!auto) {
      // A decision that belongs to P2 must never reach the solver — they would resolve an enemy
      // ability, spending the opponent's Force token and choosing their targets. Fail loudly so
      // the missing entry gets added, rather than guessing an answer and hiding the gap.
      if (decisionOwner(pending, result.context.game.currentGameState) === 2) {
        throw new Error(`Puzzle Auto Target not set for ${describePendingCard(pending)}`);
      }
      break;
    }

    const answer = (chosen: Exclude<AutoResponse, typeof NOTHING_TO_DO>) => processDispatch(
      { dispatchId: randomUUID(), dispatchType: chosen.dispatchType, dispatchData: chosen.dispatchData, fromPlayer: 2 },
      result.context,
    );
    // Also the guard against spinning: an answer the engine refuses would be sent forever.
    const stuck = (tried: ReturnType<typeof answer>) => tried.response.invalidAction || tried.context.pending === pending;
    let next = answer(auto);
    if (stuck(next)) next = answer(declineAnswer(pending));
    if (stuck(next)) throw new Error(`Puzzle Auto Target not set for ${describePendingCard(pending)}`);
    result = next;
  }

  return result;
}

/** "<Card Title> - <Subtitle>" for the card a pending came from, for the fail-fast message. */
function describePendingCard(pending: PendingResolution): string {
  const raw =
    ("cardId" in pending && typeof pending.cardId === "string" && pending.cardId) ? pending.cardId
    : ("defeatedCardId" in pending && typeof pending.defeatedCardId === "string") ? pending.defeatedCardId
    : ("leaderCardId" in pending && typeof pending.leaderCardId === "string") ? pending.leaderCardId
    : undefined;
  if (!raw) return `a "${pending.type}" decision`;
  // Ability ids carry suffixes the card DB does not know (SHD_005_leader, SHD_087-1, SEC_193_wd).
  const baseId = raw.match(/^[A-Z0-9]+_\d+/)?.[0] ?? raw;
  const title = CardTitle(baseId);
  if (!title) return raw;
  const subtitle = CardSubtitle(baseId);
  return subtitle ? `${title} - ${subtitle}` : title;
}

/**
 * How P2 divides indirect damage aimed at them (CR 8.35.1). Ordered per the rules manager, from
 * the cheapest place to soak damage to the most desperate:
 *
 *   1. Non-Sentinel units — expendable; losing one costs P2 the least.
 *   2. The base, down to its LAST point of HP.
 *   3. Sentinel units, but only as much as keeps them blocking (see sentinelSoak).
 *   4. Whatever is left goes on the base, even if that loses the game — the assignment must total
 *      exactly the damage dealt, and the base is the only sink with no per-target cap.
 *
 * Deterministic throughout, so a puzzle replays identically.
 */
function sentinelSoak(sentinel: Unit, gameState: GameState): number {
  const hp = sentinel.CurrentHP();
  if (hp <= 1) return 0;

  // Total power the solver can throw at this arena. Sentinel only matters within its own arena, so
  // units in the other one can never contribute.
  const inSpace = gameState.player2.spaceArena.some(u => u.playId === sentinel.playId);
  const attackers = inSpace ? gameState.player1.spaceArena : gameState.player1.groundArena;
  const incoming = attackers.reduce((sum, u) => sum + Unit.FromInterface(u).CurrentPower(), 0);

  // Doomed anyway: soak everything but the last point, so it still blocks one attack.
  if (incoming >= hp) return hp - 1;
  // Otherwise reserve enough that it is still standing on 1 HP once every attack has landed.
  return Math.max(0, hp - incoming - 1);
}

/**
 * How P2 spends indirect damage aimed at the SOLVER — the case where P2 holds the assign-override.
 * Offensive rather than defensive:
 *
 *   1. If it is lethal on the solver's base, take the win outright.
 *   2. Otherwise buy the best kills it can afford: READY units only (an exhausted one has already
 *      done its damage this turn), highest power first, paying exactly each one's remaining HP.
 *   3. Anything left over still lands on the base.
 *
 * `totalDamage` already includes the Hunting Aggressor bonus — buildIndirectDamage applies the
 * amount modifiers before the pending is ever created, so the lethal check sees the real number.
 */
function offensiveAssignment(
  pending: { totalDamage: number; eligibleUnitPlayIds: string[] },
  gameState: GameState,
): { playId: string; damage: number }[] {
  let left = pending.totalDamage;
  const baseMax = CardHp(gameState.player1.base.cardId) || 30;
  const baseLeft = Math.max(0, baseMax - gameState.player1.base.damage);
  if (left >= baseLeft) return [{ playId: "player1.base", damage: left }];

  const candidates = [...gameState.player1.groundArena, ...gameState.player1.spaceArena]
    .filter(u => u.ready && pending.eligibleUnitPlayIds.includes(u.playId))
    .map(u => {
      const unit = Unit.FromInterface(u);
      return { playId: u.playId, hp: unit.CurrentHP(), power: unit.CurrentPower() };
    })
    // Highest power first; ties go to the cheaper kill so the damage buys as many as it can.
    .sort((a, b) => b.power - a.power || a.hp - b.hp);

  const out: { playId: string; damage: number }[] = [];
  for (const c of candidates) {
    if (c.hp > 0 && c.hp <= left) {
      out.push({ playId: c.playId, damage: c.hp });
      left -= c.hp;
    }
  }
  if (left > 0) out.push({ playId: "player1.base", damage: left });
  return out;
}

function pickIndirectAssignment(
  pending: { totalDamage: number; eligibleUnitPlayIds: string[]; targetPlayer: PlayerId },
  gameState: GameState,
): { playId: string; damage: number }[] {
  // The chain below is a DEFENSIVE heuristic — "where do I least mind taking this". It only makes
  // sense when P2 is dividing damage aimed at themselves. When P2 holds the assign-override
  // (Devastator / Targeting Computer) the damage is aimed at the SOLVER and the goal inverts.
  if (pending.targetPlayer === 1) {
    return offensiveAssignment(pending, gameState);
  }

  // Narrowed to P2 by the early return above: from here the victim is always the opponent.
  const victim = gameState.player2;
  const basePlayId = "player2.base";
  const units = [...victim.groundArena, ...victim.spaceArena]
    .filter(u => pending.eligibleUnitPlayIds.includes(u.playId));

  const out: { playId: string; damage: number }[] = [];
  let left = pending.totalDamage;
  const put = (playId: string, amount: number) => {
    if (amount <= 0) return;
    out.push({ playId, damage: amount });
    left -= amount;
  };

  // 0. Units P2 WANTS defeated, killed outright. Only exact lethal is worth spending: the payoff
  // is the When Defeated, so a unit left alive on 1 HP has soaked the damage for nothing. Done
  // before everything else because arena order would otherwise let a bystander soak first and
  // leave too little to finish the job.
  const wantDead = units.filter(u => P2_WANTS_DEFEATED.has(u.cardId));
  const killed = new Set<string>();
  for (const u of wantDead) {
    if (left <= 0) break;
    const needed = Unit.FromInterface(u).CurrentHP();
    if (needed <= 0 || needed > left) continue; // can't finish it — don't waste damage chipping
    put(u.playId, needed);
    killed.add(u.playId);
  }

  const sentinels = units.filter(u => HasSentinel(u.cardId, u.playId, 2));
  const plain = units.filter(u => !sentinels.includes(u) && !killed.has(u.playId));

  // 1. non-Sentinel units, filled to their remaining HP
  for (const u of plain) {
    if (left <= 0) break;
    put(u.playId, Math.min(left, Unit.FromInterface(u).CurrentHP()));
  }

  // 2. base, stopping one short of defeat
  const baseMax = CardHp(victim.base.cardId) || 30;
  const baseLeft = Math.max(0, baseMax - victim.base.damage);
  let baseAssigned = 0;
  if (left > 0 && baseLeft > 1) {
    baseAssigned = Math.min(left, baseLeft - 1);
    left -= baseAssigned;
  }

  // 3. Sentinels, only as deep as keeps them useful
  for (const u of sentinels) {
    if (left <= 0) break;
    put(u.playId, Math.min(left, sentinelSoak(Unit.FromInterface(u), gameState)));
  }

  // 4. anything still unassigned lands on the base, defeat or not
  if (left > 0) {
    baseAssigned += left;
    left = 0;
  }
  if (baseAssigned > 0) out.push({ playId: basePlayId, damage: baseAssigned });

  return out;
}

/** "This pending IS accounted for, but there is legitimately nothing for P2 to do." */
const NOTHING_TO_DO = "nothing-to-do" as const;

type AutoResponse =
  | { dispatchType: DispatchType; dispatchData: DispatchData }
  | typeof NOTHING_TO_DO;

/**
 * Returns the dispatch type + data to auto-fire for Player 2, NOTHING_TO_DO when the card is
 * accounted for but cannot act, or null when no auto-response is configured at all.
 *
 * The null case is a bug, not a fallback — see the throw in processPuzzleDispatch.
 */
export function resolveAutoOption(
  pending: PendingResolution,
  gameState: GameState,
): AutoResponse | null {
  if (pending.type === "when-defeated-choice" && pending.controlledBy === 2) {
    const option = PUZZLE_AUTO_RESPONSES[pending.defeatedCardId];
    if (option && pending.options.includes(option)) {
      return { dispatchType: "choose-option", dispatchData: { option } };
    }
    return null; // unmapped — surfaces as the "Puzzle Auto Target not set" error
  }

  // TS26_66 Wartime Pirate — the opponent's 1 damage goes on the solver's best unit.
  if (pending.type === "ability-target" && pending.player === 2 && pending.cardId === "TS26_66") {
    const target = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState) ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }

  // TS26_54 Wartime Mercenaries — the opponent gives the Experience token to their own strongest unit.
  if ((pending.type === "ability-option" || pending.type === "ability-target") && pending.player === 2 && pending.cardId === "TS26_54") {
    const theirs = [...gameState.player2.groundArena, ...gameState.player2.spaceArena];
    if (pending.type === "ability-option") {
      return { dispatchType: "choose-option", dispatchData: { option: theirs.length > 0 ? "Yes" : "No" } };
    }
    const strongest = [...theirs].sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower())[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [strongest?.playId ?? pending.fromPlayIds[0]] } };
  }

  // LOF_064 Tauntaun — the opponent shields their own strongest damaged non-Vehicle unit, or declines.
  if ((pending.type === "ability-option" || pending.type === "ability-target") && pending.player === 2 && pending.cardId === "LOF_064") {
    const offered = pending.type === "ability-target" ? pending
      : pending.onYes?.type === "ability-target" ? pending.onYes : null;
    const theirs = [...gameState.player2.groundArena, ...gameState.player2.spaceArena]
      .filter(u => offered?.fromPlayIds.includes(u.playId))
      .sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower());
    if (pending.type === "ability-option") {
      return { dispatchType: "choose-option", dispatchData: { option: theirs.length > 0 ? "Yes" : "No" } };
    }
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [theirs[0]?.playId ?? pending.fromPlayIds[0]] } };
  }

  // A look-only prompt has one answer. P2 looking at cards (their Annihilator's search) just
  // acknowledges.
  if (pending.type === "view-cards" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "OK" } };
  }

  // LOF_047 T-6 Shuttle 1974 (P2's, attacked): a free Experience token for P2.
  if (pending.type === "ability-option" && pending.cardId === "LOF_047" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // TS26_33 Kouhun Assassination (the solver's): P2 never discards to let the solver shrink one of their units.
  if (pending.type === "ability-option" && pending.cardId === "TS26_33" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }
  // TS26_78 Barriss Offee (P2's): an Experience token on the solver's attacker only helps the solver.
  if (pending.type === "ability-option" && pending.cardId === "TS26_78" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }
  // TS26_73 Moralo Eval (P2's): 1 damage to a solver unit whenever their base takes combat damage.
  if (pending.type === "ability-option" && pending.cardId === "TS26_73" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "TS26_73" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, { preferUnguardedArena: true });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // SHD_241 Kragan Gorr (P2's): the Shield goes on P2's strongest eligible unit.
  if (pending.type === "ability-target" && pending.cardId === "SHD_241" && pending.player === 2) {
    const strongest241 = [...gameState.player2.groundArena, ...gameState.player2.spaceArena]
      .filter(u => pending.fromPlayIds.includes(u.playId))
      .sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower())[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [strongest241?.playId ?? pending.fromPlayIds[0]] } };
  }

  // ASH_045 Reanimated Night Trooper (P2's, When Defeated): P2 looks at their own deck and leaves the card.
  if (pending.type === "choose-one" && pending.cardId === "ASH_045" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: pending.options.find(o => o.id === "2")?.id ?? pending.options[0].id } };
  }
  if (pending.type === "ability-option" && pending.cardId === "ASH_045_discard" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }
  // TS26_39 Captain Vaughn (P2's, When Defeated): P2 draws the first card offered, then puts back their worst hand card.
  if (pending.type === "deck-search" && pending.cardId === "TS26_39" && pending.player === 2) {
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [pending.eligibleChoices[0].tempId] } };
  }
  if (pending.type === "hand-to-deck" && pending.cardId === "TS26_39" && pending.player === 2) {
    const hand39 = gameState.player2.hand;
    return hand39.length === 0 ? NOTHING_TO_DO : { dispatchType: "choose-target", dispatchData: { targetIndices: [pickDiscardIndex(hand39)] } };
  }

  // An effect that makes the OPPONENT discard (e.g. K-2SO's When Defeated) is their choice
  // to make, not the human's — and the puzzle UI only ever renders the human's own hand, so
  // prompting here would send an index into the wrong hand. P2 discards for themselves.
  if (pending.type === "discard-from-hand" && pending.targetPlayer === 2) {
    const p2Hand = gameState.player2.hand;
    // No cards to discard: returning null (rather than an unsatisfiable index) stops the
    // auto-resolve loop instead of spinning on a dispatch the engine always rejects.
    if (p2Hand.length === 0) return NOTHING_TO_DO;
    return { dispatchType: "choose-target", dispatchData: { targetIndices: [pickDiscardIndex(p2Hand)] } };
  }

  // ASH_097 Moff Gideon (Remnant Commander) controlled by the opponent (P2): his "You may return
  // a non-unique Imperial unit from your discard to your hand" When Defeated is the opponent's
  // optional ability. Auto-skip it so the human is never prompted to resolve an enemy ability —
  // returning a card to P2's hand can't affect the solver's single action phase anyway.
  if (pending.type === "ability-option" && pending.cardId === "ASH_097" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }

  // SHD_172 Krayt Dragon controlled by the opponent (P2): always fire and always hit the
  // human player's base — the worst-case, deterministic puzzle behaviour.
  if (pending.type === "ability-option" && pending.cardId === "SHD_172" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "SHD_172" && pending.player === 2) {
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: ["player1.base"] } };
  }

  // HMW_060 Vice Admiral Rampart controlled by the opponent (P2): "If an upgrade on your base would
  // be defeated, you may defeat this unit instead." Always taken. The solver chose to defeat that
  // upgrade (or forced its self-defeat), so keeping it is the worse outcome for them — while
  // Rampart is a 1/5 without Sentinel that never stands between the solver and anything.
  if (pending.type === "ability-option" && pending.cardId === "HMW_060" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }

  // SEC_193 Grand Admiral Thrawn: "An opponent may choose a non-leader unit they control. If they
  // do, this unit captures that unit. If they don't, ready this unit." Both halves are P2's call.
  // Giving up a unit is strictly worse for the solver than letting Thrawn ready, so P2 always
  // gives one up when they can — the engine already readies Thrawn outright when they cannot.
  // SEC_038 Condemn on the solver's attacker: P2 is the defending player, and disclosing gives the
  // attacker –6/–0. Offered only when P2 can disclose, and never worse for them, so they always do.
  if (pending.type === "ability-option" && pending.cardId === "SEC_038" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // SEC_002 Jabba the Hutt (deployed) controlled by the opponent (P2): when the solver's attack
  // damages one of P2's units and it survives, it may deal that much damage to one of the solver's
  // units. Free and never worse for P2, so always taken; the target is picked like Karis's below.
  if (pending.type === "ability-option" && pending.cardId === "SEC_002" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "SEC_002_deployed" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, {
      preferUnguardedArena: true,
    });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // SEC_016 Padmé Amidala controlled by the opponent (P2): the solver revealed or discarded cards
  // from P2's hand (Condemn's disclose, a Pillage). Her 1 damage is always taken — the exhaust
  // doesn't matter in a one-turn puzzle — and aimed at a solver unit.
  if (pending.type === "ability-option" && (pending.cardId === "SEC_016" || pending.cardId === "SEC_016_deal") && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "SEC_016_deal" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, { preferUnguardedArena: true });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // SEC_148 Karis Nemik controlled by the opponent (P2): "When Defeated: You may disclose
  // Aggression + Heroism. If you do, create a Spy token and ready it." Offered only when P2 can
  // disclose, and a free unit is never worse for them, so they always do — one card carrying both
  // icons when they hold one, otherwise an Aggression card first and a Heroism card second.
  if (pending.type === "ability-option" && pending.cardId === "SEC_148" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "play-from-hand" && pending.player === 2 &&
      (pending.cardId === "SEC_148" || pending.cardId === "SEC_148_A" || pending.cardId === "SEC_148_H")) {
    const hand = gameState.player2.hand.map(c => c.cardId);
    const pick = (aspects: string[], skip?: number) =>
      hand.findIndex((cardId, i) => i !== skip && CardsCanDisclose([cardId], aspects));
    const index = pending.cardId === "SEC_148"
      ? (pick(["Aggression", "Heroism"]) !== -1 ? pick(["Aggression", "Heroism"]) : pick(["Aggression"]))
      : pick([pending.cardId === "SEC_148_A" ? "Aggression" : "Heroism"], pending.excludeHandIndex);
    if (index === -1) return NOTHING_TO_DO;
    return {
      dispatchType: "choose-target",
      dispatchData: { targetZones: ["Hand"], targetPlayers: [2], targetIndices: [index] },
    };
  }
  if (pending.type === "ability-option" && pending.cardId === "SEC_193" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "SEC_193" && pending.player === 2) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "give-up");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // HMW_058 Mysterious Disappearance: "A player chooses a non-leader unit they control. You may
  // defeat that unit." When the solver names P2, P2 picks which unit is put on the line. The solver
  // will defeat it if that helps them, so P2 offers the one they lose least by: "give-up" mode, the
  // cheapest non-Sentinel unit — their blockers stay up and their best units are never exposed.
  if (pending.type === "ability-target" && pending.cardId === "HMW_058_pick" && pending.player === 2) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "dodge-defeat");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // LAW_099 Governor's Shuttle played by the solver: "Each player chooses a unit they control. Defeat those
  // units." P2 offers the one they lose least by — the cheapest non-Sentinel unit.
  if (pending.type === "ability-target" && pending.cardId === "LAW_099_p2" && pending.player === 2) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "dodge-defeat");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // LAW_093 Rio Durant bounced one of P2's units: P2 (its owner) always replays it for free, with Shielded.
  if (pending.type === "play-from-hand" && pending.cardId === "LAW_093_play" && pending.player === 2) {
    const index = pending.eligibleHandIndices?.[0];
    return index === undefined
      ? NOTHING_TO_DO
      : { dispatchType: "choose-target", dispatchData: { targetZones: ["Hand"], targetPlayers: [2], targetIndices: [index] } };
  }
  // LAW_142 Scarif Lieutenant / LAW_185 Ben Solo (P2's, When Defeated): the first legal friendly unit — a
  // buff or ready for P2's own side that the solver can't influence beyond what the board already shows.
  if (pending.type === "ability-target" && (pending.cardId === "LAW_142" || pending.cardId === "LAW_185") && pending.player === 2) {
    return pending.fromPlayIds[0]
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [pending.fromPlayIds[0]] } }
      : NOTHING_TO_DO;
  }
  // LAW_195 Overcharged Transport (P2's, When Defeated): always defeat an upgrade on one of the solver's units.
  if (pending.type === "ability-option" && pending.cardId === "LAW_195" && pending.player === 2) {
    const offered = pending.onYes?.type === "ability-target" ? pending.onYes.fromPlayIds : [];
    const solverHasOne = [...gameState.player1.groundArena, ...gameState.player1.spaceArena]
      .some(u => u.upgrades.some(up => offered.includes(up.playId)));
    return { dispatchType: "choose-option", dispatchData: { option: solverHasOne ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "LAW_195" && pending.player === 2) {
    const solverUpgrade = pending.fromPlayIds.find(id => gameState.player1.groundArena.concat(gameState.player1.spaceArena)
      .some(u => u.upgrades.some(up => up.playId === id)));
    return solverUpgrade
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [solverUpgrade] } }
      : NOTHING_TO_DO;
  }
  // LAW_080 Luke Skywalker (Profit or Be Destroyed) played by the solver: "An opponent chooses one: they
  // create a Credit token and he readies, or you may deal 5 damage to a unit." P2 takes the Credit — it
  // costs the solver nothing a one-turn puzzle can use, while the 5 damage is the solver's to use.
  if (pending.type === "choose-one" && pending.cardId === "LAW_080" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "credit" } };
  }
  // LAW_091 Val (When Defeated, P2's): "Give a Shield token to an enemy unit" — P2's enemy is a solver unit.
  if (pending.type === "ability-target" && pending.cardId === "LAW_091_wd" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, { preferUnguardedArena: true });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // LAW_047 Baze Malbus (P2's) healed by the solver: always deal the damage, aimed at a solver unit.
  if (pending.type === "ability-option" && pending.cardId === "LAW_047" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "LAW_047" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, { preferUnguardedArena: true });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // LOF_177 Time of Crisis played by the solver: P2 saves one unit from the 3 damage — the most expensive one
  // it would otherwise defeat, or their most expensive unit when none would die.
  if (pending.type === "ability-target" && pending.cardId === "LOF_177_second" && pending.player === 2) {
    const theirs = [...gameState.player2.spaceArena, ...gameState.player2.groundArena]
      .filter(u => pending.fromPlayIds.includes(u.playId));
    const dying = theirs.filter(u => Unit.FromInterface(u).CurrentHP() <= 3);
    const saved = [...(dying.length > 0 ? dying : theirs)].sort((a, b) => (CardCost(b.cardId) ?? 0) - (CardCost(a.cardId) ?? 0))[0];
    return saved ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [saved.playId] } } : NOTHING_TO_DO;
  }
  // SEC_090 Director Krennic (P2's): the unit he discards when attacked is always taken back.
  if (pending.type === "ability-option" && pending.cardId === "SEC_090" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // LOF_207 Loth-Cat (P2's), When Defeated: exhaust the solver's strongest ready ground unit, if any.
  const readySolverGround = () => gameState.player1.groundArena.filter(u => u.ready)
    .sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower());
  if (pending.type === "ability-option" && pending.cardId === "LOF_207" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: readySolverGround().length > 0 ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "LOF_207" && pending.player === 2) {
    const target = readySolverGround().find(u => pending.fromPlayIds.includes(u.playId));
    return target ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target.playId] } } : NOTHING_TO_DO;
  }

  // P2's "When Defeated" offers that help their own board — The Chancellor's Shuttle (SEC_027), Senate Warden
  // (SEC_059), Naboo Security Force (SEC_120) and Rebel Propagandist (SEC_202): always taken, on their sturdiest
  // unit. Inner Rim Coalition's ready (SEC_154) is declined: P2 takes no action, so it changes nothing.
  if (pending.type === "ability-option" && pending.player === 2
      && ["SEC_027", "SEC_059", "SEC_120", "SEC_154"].includes(pending.cardId)) {
    const takes = pending.cardId !== "SEC_154" && gameState.player2.groundArena.length + gameState.player2.spaceArena.length > 0;
    return { dispatchType: "choose-option", dispatchData: { option: takes ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.player === 2
      && ["SEC_027", "SEC_059", "SEC_120", "SEC_202"].includes(pending.cardId)) {
    const best = [...gameState.player2.spaceArena, ...gameState.player2.groundArena]
      .filter(u => pending.fromPlayIds.includes(u.playId))
      .sort((a, b) => Unit.FromInterface(b).CurrentHP() - Unit.FromInterface(a).CurrentHP())[0];
    return best ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [best.playId] } } : NOTHING_TO_DO;
  }
  // The disclose behind Senate Warden / Naboo Security Force: the first card with the icon.
  if (pending.type === "play-from-hand" && pending.player === 2 && (pending.cardId === "SEC_059" || pending.cardId === "SEC_120")) {
    const icon = pending.cardId === "SEC_059" ? "Vigilance" : "Command";
    const index = gameState.player2.hand.findIndex(c => CardsCanDisclose([c.cardId], [icon]));
    return index === -1 ? NOTHING_TO_DO
      : { dispatchType: "choose-target", dispatchData: { targetZones: ["Hand"], targetPlayers: [2], targetIndices: [index] } };
  }

  // TWI_222 Political Pressure: P2 always discards, so the solver gets no Battle Droids.
  if (pending.type === "ability-option" && pending.cardId === "TWI_222" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // TWI_238 Merciless Contest, SOR_040 Avenger, SOR_041 Power of the Dark Side: P2 picks which of their units
  // the solver's card defeats.
  if (pending.type === "ability-target" && pending.player === 2
      && (pending.cardId === "TWI_238_second" || pending.cardId === "SOR_040" || pending.cardId === "SOR_041")) {
    const target = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "dodge-defeat");
    return target ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } } : NOTHING_TO_DO;
  }
  // SHD_246 Grey Squadron Y-Wing: P2 names whatever soaks the 2 damage best; their base only with no unit.
  if (pending.type === "ability-target" && pending.cardId === "SHD_246_pick" && pending.player === 2) {
    const unit = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak");
    return { dispatchType: "choose-target", dispatchData: unit ? { targetPlayIds: [unit] } : { targetZones: ["Base"], targetPlayers: [2] } };
  }
  // TWI_181 Elite P-38 Starfighter (P2), When Defeated: 1 damage to the solver's most damaged unit.
  if (pending.type === "ability-option" && pending.cardId === "TWI_181" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "TWI_181" && pending.player === 2) {
    const target = [...gameState.player1.spaceArena, ...gameState.player1.groundArena]
      .filter(u => pending.fromPlayIds.includes(u.playId))
      .sort((a, b) => Unit.FromInterface(a).CurrentHP() - Unit.FromInterface(b).CurrentHP())[0];
    return target ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target.playId] } } : NOTHING_TO_DO;
  }
  // SEC_207 Lightmaker (P2), When Defeated: the arena where the solver has more ready units.
  if (pending.type === "choose-one" && pending.cardId === "SEC_207" && pending.player === 2) {
    const ready = (arena: { ready: boolean }[]) => arena.filter(u => u.ready).length;
    const option = ready(gameState.player1.spaceArena) > ready(gameState.player1.groundArena) ? "Space" : "Ground";
    return { dispatchType: "choose-option", dispatchData: { option } };
  }

  // LOF_065 Watto on the solver's attacker: P2 always lets them draw, the weaker of the two in one turn.
  if (pending.type === "ability-option" && pending.cardId === "LOF_065" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }
  // SHD_227 Look the Other Way: P2 is only asked when they can pay, and always does.
  // SEC_052 Diplomatic Immunity (on P2's unit) and LOF_252 The Daughter (P2's): always taken.
  if (pending.type === "ability-option" && pending.player === 2 && ["SHD_227", "SEC_052", "LOF_252"].includes(pending.cardId)) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // A multi-icon disclose by P2: the next unused card that shows one of the icons still needed.
  if (pending.type === "play-from-hand" && pending.player === 2 && pending.discloseNeeds) {
    const index = gameState.player2.hand.findIndex((c, i) => !pending.discloseUsed?.includes(i)
      && pending.discloseNeeds!.some(aspect => CardsCanDisclose([c.cardId], [aspect])));
    return index === -1 ? NOTHING_TO_DO
      : { dispatchType: "choose-target", dispatchData: { targetZones: ["Hand"], targetPlayers: [2], targetIndices: [index] } };
  }
  // Steela Gerrera (P2's), When Defeated: declined — it only hurts their own base in a one-turn puzzle.
  if (pending.type === "ability-option" && pending.cardId === "TWI_146" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }
  // P2's When Defeated: Creditor's Claim (SEC_039) takes the solver's biggest eligible unit; Arihnda Pryce
  // (SEC_136) sacrifices their cheapest unit to hit the solver's base.
  if (pending.type === "ability-option" && pending.cardId === "SEC_039" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
  }
  if (pending.type === "ability-option" && pending.cardId === "SEC_136" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "SEC_039" && pending.player === 2) {
    const target = [...gameState.player1.spaceArena, ...gameState.player1.groundArena]
      .filter(u => pending.fromPlayIds.includes(u.playId))
      .sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower())[0];
    return target ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target.playId] } } : NOTHING_TO_DO;
  }
  if (pending.type === "ability-target" && pending.cardId === "SEC_136" && pending.player === 2) {
    const target = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "give-up");
    return target ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } } : NOTHING_TO_DO;
  }

  // HMW_197 Cid Scaleback played by the solver: "An opponent chooses a unit they control. Give a Weakness
  // token to it." P2 offers the sturdiest non-Sentinel unit, so the –1/–1 does the least ("soak").
  if (pending.type === "ability-target" && pending.cardId === "HMW_197" && pending.player === 2) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // HMW_244 Separatist Harbinger played by the solver: "An opponent chooses a unit or base they control. You
  // may deal 2 damage to it." P2 names the unit that soaks it best; with no unit, their base. (The "may" is
  // the solver's, so it still reaches them.)
  if (pending.type === "ability-target" && pending.cardId === "HMW_244_pick" && pending.player === 2) {
    const unitId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak");
    const targetPlayId = unitId ?? pending.fromPlayIds.find(id => id === "player2.base") ?? null;
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // HMW_218 New Tactics on a P2 unit: its OWNER chooses top or bottom of their deck. In a one-turn puzzle the
  // difference is moot; the bottom keeps it from ever being redrawn.
  if (pending.type === "choose-one" && pending.cardId === "HMW_218" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "bottom" } };
  }
  // LAW_096 Rhydonium Detonation played by the solver: "Each player may return a non-leader unit to its owner's
  // hand." P2 always does, saving their most expensive unit from the wipe that follows.
  if (pending.type === "ability-option" && (pending.cardId === "LAW_096" || pending.cardId === "LAW_096_last") && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && (pending.cardId === "LAW_096" || pending.cardId === "LAW_096_last") && pending.player === 2) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "save");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }
  // HMW_196 Qimir controlled by the opponent (P2), defeated by the solver: "You may discard the top card of your
  // deck. If it's not Villainy, give a Weakness token to an enemy unit." Free for P2, so always taken; the token
  // goes on a solver unit like Karis's below.
  if (pending.type === "ability-option" && pending.cardId === "HMW_196" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && pending.cardId === "HMW_196_weakness" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, { preferUnguardedArena: true });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // SHD_014 Cad Bane (either side): "an opponent chooses a unit they control. Deal N damage to it."
  // P2 picks which of their own units eats it — see pickOpponentOwnUnit's "soak" mode.
  if (pending.type === "ability-target" && pending.cardId === "SHD_014" && pending.player === 2) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // LOF_031 Karis controlled by the opponent (P2): "When Defeated: You may use the Force. If you
  // do, give a unit –2/–2 for this phase." Both halves are P2's call.
  //
  // Note the –2/–2 deliberately does NOT chase a kill. A unit with a When Defeated ability is
  // often worth MORE to the solver dead than alive, so defeating one can hand them the puzzle;
  // blunting the biggest live threat is the reliably worse outcome for them.
  if (pending.type === "ability-option" && pending.cardId === "LOF_031" && pending.player === 2) {
    // The engine offers this whenever ANY unit is in play, including when they are all P2's own.
    // Spending the Force to debuff yourself is strictly worse than skipping, so decline instead.
    const option = solverHasAnyUnit(gameState) ? "Yes" : "No";
    return { dispatchType: "choose-option", dispatchData: { option } };
  }
  if (pending.type === "ability-target" && pending.cardId === "LOF_031" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState, {
      preferUnguardedArena: true,
    });
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // Indirect damage the OPPONENT must divide. Who assigns is not always the victim — Devastator
  // (JTL_143) and Targeting Computer (JTL_171) hand it to the dealer — so mirror the same rule the
  // engine uses rather than assuming targetPlayer.
  if (pending.type === "indirect-damage") {
    const assigning =
      pending.targetPlayer !== pending.sourcePlayer
      && (PlayerAssignsOwnIndirectDamage(pending.sourcePlayer)
          || UnitAssignsOwnIndirectDamage(pending.sourcePlayId, pending.sourcePlayer))
        ? pending.sourcePlayer
        : pending.targetPlayer;
    if (assigning !== 2) return null; // the solver's own call — hand it to them
    return {
      dispatchType: "choose-target",
      dispatchData: { spreadDamageAssignments: pickIndirectAssignment(pending, gameState) },
    };
  }
  // P2 choosing who to aim indirect damage at always picks the solver.
  if (pending.type === "choose-indirect-target" && pending.sourcePlayer === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Opponent" } };
  }

  // A bounty is collected by the opponent of the bountied unit's controller, so whenever the
  // SOLVER defeats a unit carrying one, the decision is P2's. Nothing here was mapped, so every
  // such bounty threw "Puzzle Auto Target not set" — which is what made attacking (or defeating) a
  // unit wearing Guild Target look like the board locking up.
  //
  // P2 always collects: taking the bounty is never worse for them than declining.
  if (pending.type === "bounty" && pending.collectingPlayer === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // "When Defeated: Deal N damage to a base" on one of the OPPONENT's units. Either base is a
  // legal choice, so the decision is theirs the moment the solver kills it — and P2 always aims
  // at the solver. Keyed off the shared table so every card in it is covered, not just the first.
  if (pending.type === "ability-target" && pending.player === 2
      && WhenDefeatedBaseDamage(pending.cardId) !== undefined) {
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: ["player1.base"] } };
  }
  // SHD_173 Guild Target's bounty then asks for a base — always the solver's.
  if (pending.type === "ability-target" && pending.player === 2
      && (pending.cardId === "SHD_173_2" || pending.cardId === "SHD_173_3")) {
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: ["player1.base"] } };
  }
  // SHD_068 Public Enemy's bounty gives a Shield to one of P2's own units. "soak" picks the one
  // best placed to survive, which is the most annoying place for the solver to find a Shield.
  // SHD_058 Val's When Defeated gives 2 Experience tokens to one of P2's own units — same reasoning.
  if (pending.type === "ability-target" && pending.player === 2
      && (pending.cardId === "SHD_068" || pending.cardId === "SHD_058_wd")) {
    const targetPlayId = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak");
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // Damage-prevention replacements on P2's side. SEC_101 Queen Amidala ("defeat another friendly
  // unit that shares a trait with this unit") and ASH_062 The Mandalorian ("defeat a Shield token
  // on him") are both paid only when the damage would otherwise defeat the covered unit. Ability
  // damage offers are `<kind>_ability|…`; combat offers use the bare card id.
  if (pending.type === "ability-option" && pending.player === 2
      && (pending.cardId === "SEC_101" || pending.cardId.startsWith("SEC_101_ability|")
        || pending.cardId === "ASH_062" || pending.cardId.startsWith("ASH_062_ability|"))) {
    return { dispatchType: "choose-option", dispatchData: { option: preventedDamageIsLethal(pending, gameState) ? "Yes" : "No" } };
  }
  if (pending.type === "ability-target" && pending.player === 2
      && (pending.cardId === "SEC_101_combat" || pending.cardId.startsWith("SEC_101_sacrifice|"))) {
    const targetPlayId = pickAmidalaSacrifice(pending.fromPlayIds, gameState);
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // P2's own "may" abilities from the 2026-12-28 batch that the solver can set off. LOF_115, SEC_153,
  // SEC_159 and HMW_044 are declined: none of them can change a single action phase enough to be worth
  // answering their follow-up prompts.
  if (pending.type === "ability-option" && pending.player === 2
      && ["LOF_115", "SEC_153", "SEC_159", "HMW_044"].includes(pending.cardId)) {
    return { dispatchType: "choose-option", dispatchData: { option: "No" } };
  }
  // JTL_073 Grim Valor on a P2 unit: exhaust the solver's best ready unit.
  if (pending.type === "ability-option" && pending.cardId === "JTL_073" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
  }
  // TS26_27 Fortune and Glory's Bounty, collected by P2: their sturdiest unit captures the solver's best one.
  if (pending.type === "ability-target" && pending.player === 2 && pending.cardId === "TS26_27_captor") {
    const captor = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak") ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [captor] } };
  }
  if (pending.type === "ability-target" && pending.player === 2
      && (pending.cardId === "JTL_073" || pending.cardId === "TS26_27_victim")) {
    const target = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState) ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }

  // Choices the second 2026-12-28 batch can hand to P2.
  if (pending.type === "ability-option" && pending.player === 2) {
    // LAW's Vizago / Lom Pyke: paying to deny the draw, and healing 5, are both bad news for the solver.
    if (pending.cardId === "SEC_218" || pending.cardId === "TS26_51") {
      return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
    }
    // Syril Karn: discard only when the 2 damage would defeat the unit.
    if (pending.cardId === "SEC_133_discard") {
      const unit = [...gameState.player2.groundArena, ...gameState.player2.spaceArena].find(u => u.playId === pending.sourcePlayId);
      const lethal = !!unit && Unit.FromInterface(unit).CurrentHP() <= 2;
      return { dispatchType: "choose-option", dispatchData: { option: lethal ? "Yes" : "No" } };
    }
    if (pending.cardId === "ASH_210") {
      return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
    }
  }
  if (pending.type === "ability-target" && pending.player === 2 && pending.cardId === "LAW_216") {
    const target = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "soak") ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }
  if (pending.type === "ability-target" && pending.player === 2 && pending.cardId === "ASH_210") {
    const target = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState) ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }
  // P2's Sifo-Dyas / Rogue One: they never get to use what a search would set up, so take nothing.
  if (pending.type === "deck-search" && pending.player === 2 && (pending.cardId === "LOF_117" || pending.cardId === "LAW_119")) {
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [] } };
  }
  // P2's Mother Talzin: strip the solver's most expensive card.
  if (pending.type === "peek-hand" && pending.peekingPlayer === 2 && pending.thenGrantUnitPlay === "TS26_26") {
    const hand = gameState.player1.hand;
    const index = hand.reduce((best, c, i) => (CardCost(c.cardId) ?? 0) > (CardCost(hand[best].cardId) ?? 0) ? i : best, 0);
    return { dispatchType: "choose-target", dispatchData: { targetIndices: [index] } };
  }

  // Choices the third 2026-12-28 batch can hand to P2.
  if (pending.type === "ability-option" && pending.player === 2) {
    // Paying to stay ready and keeping their unit are both bad news for the solver.
    if (pending.cardId === "READY_TAX" || pending.cardId === "LOF_222") {
      return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
    }
    // Playing Vermillion's card would hand the solver Credits; doubling tokens costs them Jerjerrod.
    if (pending.cardId === "LAW_215_play" || pending.cardId === "ASH_094") {
      return { dispatchType: "choose-option", dispatchData: { option: "No" } };
    }
    if (pending.cardId === "TWI_210") {
      return { dispatchType: "choose-option", dispatchData: { option: solverHasAnyUnit(gameState) ? "Yes" : "No" } };
    }
  }
  if (pending.type === "ability-target" && pending.player === 2 && (pending.cardId === "TWI_210" || pending.cardId === "HMW_188")) {
    const target = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState) ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }
  if (pending.type === "ability-target" && pending.player === 2 && pending.cardId === "LOF_043_sacrifice") {
    const target = pickOpponentOwnUnit(pending.fromPlayIds, gameState, "dodge-defeat") ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }
  if (pending.type === "choose-one" && pending.player === 2) {
    // Let the Wookiee Win: the resources are the weaker gift unless the solver has spent none.
    if (pending.cardId === "SHD_205") return { dispatchType: "choose-option", dispatchData: { option: "resources" } };
    // Giant Gorax: what P2 holds barely matters in one action phase, so give up a card and a resource.
    if (pending.cardId === "HMW_188") return { dispatchType: "choose-option", dispatchData: { option: "discard" } };
    if (pending.cardId === "HMW_188_resource") return { dispatchType: "choose-option", dispatchData: { option: pending.options[0].id } };
  }
  // Elzar Mann's opponent must draw an event.
  if (pending.type === "deck-search" && pending.player === 2 && pending.cardId === "ASH_224") {
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [pending.eligibleChoices[0].tempId] } };
  }
  // Reveal Intentions: P2 strips the solver's most expensive card.
  if (pending.type === "peek-hand" && pending.peekingPlayer === 2 && pending.thenBothDraw) {
    const hand = gameState.player1.hand;
    const index = hand.reduce((best, c, i) => (CardCost(c.cardId) ?? 0) > (CardCost(hand[best].cardId) ?? 0) ? i : best, 0);
    return { dispatchType: "choose-target", dispatchData: { targetIndices: [index] } };
  }

  // JTL_104 Raddus controlled by the opponent (P2): its When Defeated deals damage equal to its
  // power to one of the solver's units. Auto-pick the worst-case target — ready units first, then
  // highest current power (see pickOpponentTargetAmongMyUnits).
  if (pending.type === "ability-target" && pending.cardId === "JTL_104" && pending.player === 2) {
    const targetPlayId = pickOpponentTargetAmongMyUnits(pending.fromPlayIds, gameState);
    return targetPlayId
      ? { dispatchType: "choose-target", dispatchData: { targetPlayIds: [targetPlayId] } }
      : NOTHING_TO_DO;
  }

  // HMW / JTL_049 L3-37 — keeping her as a Pilot is worse for the solver than losing her, and she
  // goes on the opponent's strongest eligible Vehicle.
  if (pending.type === "ability-option" && pending.cardId === "JTL_049" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  // SHD_008 Boba Fett — +1/+0 goes on the opponent's strongest unit.
  if (pending.type === "ability-option" && pending.cardId === "SHD_008" && pending.player === 2) {
    return { dispatchType: "choose-option", dispatchData: { option: "Yes" } };
  }
  if (pending.type === "ability-target" && pending.player === 2
      && (pending.cardId === "JTL_049" || pending.cardId === "SHD_008")) {
    const target = strongestOwnUnit(pending.fromPlayIds, gameState) ?? pending.fromPlayIds[0];
    return { dispatchType: "choose-target", dispatchData: { targetPlayIds: [target] } };
  }

  return genericAnswer(pending, gameState);
}

/** The highest-power unit of the opponent's among `playIds`; ties keep arena order. */
function strongestOwnUnit(playIds: string[], gameState: GameState): string | undefined {
  return [...gameState.player2.groundArena, ...gameState.player2.spaceArena]
    .filter(u => playIds.includes(u.playId))
    .sort((a, b) => Unit.FromInterface(b).CurrentPower() - Unit.FromInterface(a).CurrentPower())[0]?.playId;
}

/**
 * Optional abilities with no answer of their own: the CPU declines them, which is always legal.
 * Give one an entry in resolveAutoOption when declining isn't the worst case for the solver.
 */
const CPU_DECLINES = new Set([
  "ASH_109", "ASH_132", "JTL_096", "JTL_102", "JTL_153", "SEC_062", "SEC_109", "SEC_181", "SEC_182", "SEC_184",
  "SHD_012", "SHD_012_2", "SHD_076_rescue", "SHD_177", "SHD_223", "SHD_236", "SOR_006_OA", "SOR_009", "SOR_047",
  "SOR_055", "SOR_088", "SOR_121", "SOR_136", "SOR_206", "SOR_215", "SOR_240", "TWI_193",
]);

/**
 * Prompts whose answer doesn't depend on which card raised them. Player 2's only: the solver's
 * own decisions are never answered for them.
 */
function genericAnswer(pending: PendingResolution, gameState: GameState): AutoResponse | null {
  if (decisionOwner(pending, gameState) !== 2) return null;
  const choose = (option: string): AutoResponse => ({ dispatchType: "choose-option", dispatchData: { option } });
  const target = (...targetPlayIds: string[]): AutoResponse => ({ dispatchType: "choose-target", dispatchData: { targetPlayIds } });
  switch (pending.type) {
    case "ability-option":
      // Ambush belongs to whichever unit just entered, so it has no card of its own to key on.
      if (pending.onYes?.type === "attack-target" && pending.onYes.source === "ambush") return choose("Yes");
      // SOR_189 Leia: "ready a resource (Yes) or exhaust a unit (No)" — readying costs the solver nothing.
      if (pending.cardId === "SOR_189") return choose("Yes");
      return CPU_DECLINES.has(pending.cardId) ? choose("No") : null;
    case "budget-select":
    case "reveal-discard":
      return target(); // "any number of": none
    case "trigger-order":
    case "on-attack-order":
      return choose(pending.triggers[0].label);
    case "trigger-player-order":
      return choose("Mine");
    case "defeat-copy":
      // The copy just played stays in play: it is the fresher one.
      return target(pending.eligiblePlayIds.find(id => id !== pending.enteringPlayId) ?? pending.eligiblePlayIds[0]);
    case "attack-target": {
      // By prompt, not just by board: an Ambush attack may not go for a base.
      const { unitPlayIds, includesBase } = attackPromptTargets(gameState, pending);
      if (includesBase) return { dispatchType: "choose-target", dispatchData: { targetZones: ["Base"], targetPlayers: [1] } };
      return unitPlayIds.length > 0 ? target(unitPlayIds[0]) : null;
    }
    case "trench-reveal": {
      const best = [...pending.revealed].sort((a, b) => (CardCost(b.cardId) ?? 0) - (CardCost(a.cardId) ?? 0));
      const count = pending.stage === "opponent-discard" ? Math.min(2, best.length) : 1;
      return target(...best.slice(0, count).map(c => c.tempId));
    }
    case "credit-payment-option":
      return choose("No");
    case "credit-payment-amount":
      return choose(String(pending.minForced));
    default:
      return null;
  }
}
