import type { GameState } from "@/lib/engine/game";
import type { PlayerId } from "@/lib/engine/core-models";
import type { AttackTargetPending } from "@/server/engine/pending-resolution";
import { CardAspects } from "@/server/engine/card-db/generated";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { AttackAbilityCardIds } from "@/server/engine/card-db/keyword-dictionaries.ts/support";
import { AmbushMayAttackBases, GetOtherPlayer, GetPlayer, GetUnitByPlayId, LOF_211_UNATTACKABLE } from "@/server/engine/core-functions";
import { Unit } from "@/server/engine/unit";

// What a unit may attack: the one answer used to offer targets, to accept them, and to decide
// whether an attack can start at all.

/**
 * Units that PRINT "this unit can't attack bases". Kept separate from the granted effects below
 * because a printed restriction has no moment at which to attach one: a unit placed straight onto
 * the board by a puzzle never runs the play-a-card path, and would otherwise be free to attack
 * bases with nothing to catch it.
 */
function UnitPrintsCantAttackBases(cardId: string): boolean {
  switch (cardId) {
    case "ASH_034": // Wicket — Yub Nub!
      return true;
    default:
      return false;
  }
}

/**
 * True while this unit cannot attack bases, whether printed on it or granted. Granted effects are
 * registered by convention as a `<cardId>_no_base` current effect on the attacker — JTL_206 Fly
 * Casual (for the phase), LOF_124 Niman Strike (for the attack).
 */
export function UnitCantAttackBases(game: GameState, attackerPlayId: string, attackerCardId?: string): boolean {
  if (attackerCardId !== undefined && UnitPrintsCantAttackBases(attackerCardId)) {
    // A printed restriction is an ability, so it goes away with the unit's abilities.
    const unit = GetUnitByPlayId(game, attackerPlayId);
    if (!unit || !Unit.FromInterface(unit).LostAbilities()) return true;
  }
  return game.currentEffects.some(
    e => e.cardId.endsWith("_no_base") && e.targetPlayId === attackerPlayId,
  );
}

/**
 * Whether an enemy unit may be chosen as an attack target at all, before Sentinel narrows the
 * list. Shared by the same-arena and the cross-arena (Strafing Gunship, Red Leader) branches so a
 * "can't be attacked" rule can never be skipped by attacking from the other arena.
 *   - Hidden: units that entered play this phase (not rescued ones) — unless they have Sentinel.
 *   - SOR_142 Explosives Artist: while 3+ distinct aspects among other friendly units.
 *   - ASH_035 Tatooine Repulsor Train: while its controller has 2+ exhausted units (itself included).
 * Every one of them is overridden by the unit having Sentinel.
 */
function unitCanBeAttacked(game: GameState, u: Unit, enteredThisPhase: Set<string>): boolean {
  // LOF_211 Dooku — "can't be attacked for this phase" outranks even Sentinel.
  if (game.currentEffects.some(e => e.cardId === LOF_211_UNATTACKABLE && e.targetPlayId === u.playId)) return false;
  // TWI_195 Sabine Wren — "While this unit is exhausted, she can't be attacked."
  if (u.cardId === "TWI_195" && !u.ready && !Unit.FromInterface(u).LostAbilities()) return false;
  // SEC_135 Muckraker Crab Droid — "While this unit is ready, it can't be attacked."
  if (u.cardId === "SEC_135" && u.ready && !Unit.FromInterface(u).LostAbilities()) return false;
  if (HasSentinel(u.cardId, u.playId, u.controller)) return true;
  if (HasHidden(u.cardId, u.playId, u.controller) && enteredThisPhase.has(u.playId)) return false;
  if (Unit.FromInterface(u).LostAbilities()) return true;
  const friends = [...GetPlayer(game, u.controller).groundArena, ...GetPlayer(game, u.controller).spaceArena];
  if (u.cardId === "SOR_142") {
    const otherFriendlyAspects = new Set(friends.filter(f => f.playId !== u.playId).flatMap(f => CardAspects(f.cardId)));
    if (otherFriendlyAspects.size >= 3) return false;
  }
  if (u.cardId === "ASH_035" && friends.filter(f => !f.ready).length >= 2) return false;
  return true;
}

export function computeAttackTargets(
  game: GameState,
  attacker: Unit,
  /**
   * An ability source the attacker is ABOUT to gain but hasn't yet — used when offering Support:
   * eligibility is computed before the grant exists, and the supporter may be what gives the unit
   * a legal target at all (ASH_037 Red Leader's "may attack units in either arena").
   */
  pendingAbilityCardId?: string,
): { unitPlayIds: string[]; includesBase: boolean } {
  const inGround =
    game.player1.groundArena.some(u => u.playId === attacker.playId) ||
    game.player2.groundArena.some(u => u.playId === attacker.playId);
  const arena = inGround ? "Ground" : "Space";
  const defenderPlayer = GetOtherPlayer(attacker.controller);
  const p = GetPlayer(game, defenderPlayer);
  const opposing = (arena === "Ground" ? p.groundArena : p.spaceArena) as Unit[];

  // Hidden: exclude units played/deployed/created this phase. Rescued units (returned-to-play)
  // do not regain Hidden protection — only the original play/deploy/create triggers it.
  const enteredThisPhase = new Set(
    game.roundState.cardsEnteredPlayThisPhase
      .filter(e => e.reason !== "returned-to-play")
      .map(e => e.playId)
  );
  const visible = opposing.filter(u => unitCanBeAttacked(game, u, enteredThisPhase));

  // Attackers that reach outside their own arena. Strafing Gunship (SOR_212) is a space unit that
  // can also hit enemy ground units; Red Leader (ASH_037) "may attack units in either arena", and
  // Support can hand that reach to a unit in either arena — hence the ability-source scan.
  const otherArena = (arena === "Ground" ? p.spaceArena : p.groundArena) as Unit[];
  const abilitySources = [
    ...AttackAbilityCardIds(Unit.FromInterface(attacker)),
    ...(pendingAbilityCardId ? [pendingAbilityCardId] : []),
  ];
  const reachesOtherArena =
    (attacker.cardId === "SOR_212" && arena === "Space" && !Unit.FromInterface(attacker).LostAbilities())
    || (attacker.cardId === "JTL_259" && arena === "Ground" && !Unit.FromInterface(attacker).LostAbilities()) // Retrofitted Airspeeder
    || abilitySources.includes("ASH_037");

  let finalVisible = visible;
  if (reachesOtherArena) {
    const visibleOther = otherArena.filter(u => unitCanBeAttacked(game, u, enteredThisPhase));
    finalVisible = [...visible, ...visibleOther];
  }

  const sentinels = finalVisible.filter((u) => {
    try {
      return HasSentinel(u.cardId, u.playId, u.controller);
    } catch {
      return false;
    }
  });

  if (sentinels.length > 0 && !HasSaboteur(attacker.cardId, attacker.playId, attacker.controller)) {
    return { unitPlayIds: sentinels.map((u) => u.playId), includesBase: false };
  }
  const entrenchedUnit = attacker.upgrades.some(u => u.cardId === "SOR_072");
  const cantAttackBase = UnitCantAttackBases(game, attacker.playId, attacker.cardId);
  return { unitPlayIds: finalVisible.map((u) => u.playId), includesBase: !entrenchedUnit && !cantAttackBase };
}

/**
 * The targets of one attack prompt: the board's answer, narrowed by what started the attack
 * (SOR_110 Frontline Shuttle may not go for a base; Ambush only with HMW_053 Fett's Firespray).
 */
export function attackPromptTargets(game: GameState, pending: AttackTargetPending): { unitPlayIds: string[]; includesBase: boolean } {
  const attacker = GetUnitByPlayId(game, pending.attackerPlayId);
  if (!attacker) return { unitPlayIds: [], includesBase: false };
  const { unitPlayIds, includesBase } = computeAttackTargets(game, attacker);
  return {
    unitPlayIds,
    includesBase: includesBase && pending.source !== "SOR_110"
      && (pending.source !== "ambush" || AmbushMayAttackBases(attacker.controller as PlayerId)),
  };
}
