import { GetGame } from "@/server/engine/core-functions";
import { MarkTokenCreated, MarkUpgradeDefeated } from "@/server/engine/core-functions";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import { CardArena, CardTitle } from "@/server/engine/card-db/generated";
import { Unit } from "@/server/engine/unit";
import { GetUnitsForPlayer, QueueUnitEnteredPlayReaction, TraitContains, UnitsEnterPlayReady } from "@/server/engine/core-functions";
import type { GameState } from "@/lib/engine/game";
import { IsTokenUpgrade } from "@/server/engine/card-db/upgrade-attach-restrictions";
import type { CardInPlay, PlayerId, Unit as UnitInterface } from "@/lib/engine/core-models";
import { POWER_MOD } from "@/lib/engine/core-models";

/**
 * THE way a token upgrade (Shield, Experience, Advantage, Weakness…) goes onto a unit. Attaches it —
 * owned and controlled by whoever holds the unit, so it travels with the unit — and records that
 * `giver` gave a token upgrade this phase (HMW_005 Jar Jar Binks).
 *
 * `giver` is the player whose effect gives the token, NOT necessarily the unit's controller: a
 * Weakness you put on an enemy unit was given by you; the opponent's Weakness on your unit was not.
 * tests/unit/engine/token-upgrade-chokepoint.test.ts fails if a token is pushed onto a unit anywhere
 * else.
 */
export function GiveTokenUpgrade(
  game: GameState,
  target: UnitInterface,
  tokenCardId: string,
  giver: PlayerId,
): CardInPlay {
  MarkTokenCreated(game, giver);
  recordForJerjerrod(game, giver, `upgrade|${tokenCardId}|${target.playId}`);
  const token: CardInPlay = {
    cardId: tokenCardId,
    playId: String(game.nextPlayId++),
    owner: target.owner,
    controller: target.controller,
  };
  target.upgrades.push(token);
  const given = game.roundState.tokenUpgradesGivenThisPhase ??= [];
  if (!given.includes(giver)) given.push(giver);
  return token;
}

/** Whether `player` gave a token upgrade to a unit this phase (HMW_005 Jar Jar Binks). */
export function PlayerGaveTokenUpgradeThisPhase(game: GameState, player: PlayerId): boolean {
  return (game.roundState.tokenUpgradesGivenThisPhase ?? []).includes(player);
}

/** SOR_T02 — the Shield token. */
export const SHIELD_TOKEN = "SOR_T02";

/**
 * TWI_203 Chancellor Palpatine (Wartime Chancellor) — "Each token unit you create enters play
 * ready." A constant ability read at creation time, so it lives at the one chokepoint every
 * Create* helper funnels through rather than being repeated per token type.
 */
function tokensEnterReadyFor(game: GameState, player: PlayerId): boolean {
  const pState = player === 1 ? game.player1 : game.player2;
  return [...pState.groundArena, ...pState.spaceArena].some(
    u => u.cardId === "TWI_203" && !Unit.FromInterface(u).LostAbilities(),
  );
}

type EnteredPlayEntry = GameState["roundState"]["cardsEnteredPlayThisPhase"][number];

/**
 * THE way a unit's entry into play is recorded — played, created, deployed, rescued or returned.
 * Writes the entered-play ledger and resolves what reacts to ANY unit entering play, so every
 * route into the arena gets the same treatment. Call it once the unit is in the arena.
 *
 * IC27_076 Clone Commander Cody — "When another friendly Republic unit enters play: Give an
 * Experience token to it." Mandatory and targetless, so it is applied here rather than bagged;
 * Clone Trooper tokens and deployed Republic leaders count. One token per Cody.
 */
export function RecordEnteredPlay(game: GameState, entry: EnteredPlayEntry, gameLog?: string[]): void {
  game.roundState.cardsEnteredPlayThisPhase.push(entry);
  const pState = entry.fromPlayer === 1 ? game.player1 : game.player2;
  const unit = [...pState.groundArena, ...pState.spaceArena].find(u => u.playId === entry.playId);
  if (!unit) return;

  // HMW_225 Boba Fett (Family Found) — "When a friendly unit with Ambush enters play: Give it Raid 1
  // and Saboteur for this phase." Mandatory and targetless, so it lands here, before the entering
  // unit's own Ambush attack is offered — the Raid has to be there for that attack. Boba reacts to
  // his own entry too (he is in the arena by now, with Ambush printed on him).
  const bobas = [...pState.groundArena, ...pState.spaceArena]
    .filter(u => u.cardId === "HMW_225" && !Unit.FromInterface(u).LostAbilities());
  if (bobas.length > 0 && HasAmbush(unit.cardId, unit.playId, entry.reason === "played" ? "Hand" : undefined, unit.controller)) {
    game.currentEffects.push({ cardId: "HMW_225", duration: "Phase", affectedPlayer: unit.controller, targetPlayId: unit.playId });
    gameLog?.push(`${CardTitle("HMW_225")}: ${CardTitle(unit.cardId)} gains Raid 1 and Saboteur for this phase.`);
  }

  // ASH_041 Outcast — "When a friendly unit enters play (including this one): It gets +1/+0 for
  // this phase." Mandatory and targetless; one +1/+0 per Outcast in play, and it counts itself.
  const outcasts = [...pState.groundArena, ...pState.spaceArena]
    .filter(u => u.cardId === "ASH_041" && !Unit.FromInterface(u).LostAbilities());
  for (let i = 0; i < outcasts.length; i++) {
    game.currentEffects.push({ cardId: POWER_MOD, duration: "Phase", affectedPlayer: unit.controller, targetPlayId: unit.playId, value: 1 });
    gameLog?.push(`${CardTitle("ASH_041")}: gave +1/+0 to ${CardTitle(unit.cardId)} for this phase.`);
  }

  if (!TraitContains(unit.cardId, "Republic", unit.controller, unit.playId)) return;
  const codys = [...pState.groundArena, ...pState.spaceArena]
    .filter(u => u.cardId === "IC27_076" && u.playId !== unit.playId && !Unit.FromInterface(u).LostAbilities());
  for (let i = 0; i < codys.length; i++) {
    GiveTokenUpgrade(game, unit, EXPERIENCE_TOKEN, unit.controller);
    gameLog?.push(`${CardTitle("IC27_076")}: gave an Experience token to ${CardTitle(unit.cardId)}.`);
  }
}

/** ASH_094 Moff Jerjerrod: what was just created, so that defeating him can create it again. */
const JERJERROD_MADE = "ASH_094_made";
function recordForJerjerrod(game: GameState, player: PlayerId, made: string): void {
  const units = player === 1 ? [...game.player1.groundArena, ...game.player1.spaceArena] : [...game.player2.groundArena, ...game.player2.spaceArena];
  if (!units.some(u => u.cardId === "ASH_094" && !Unit.FromInterface(u).LostAbilities())) return;
  if (!game.currentEffects.some(e => e.cardId.startsWith(JERJERROD_MADE) && e.affectedPlayer === player)) {
    game.triggerBag.push({ triggerType: "card-played-reaction", cardId: "ASH_094", fromPlayer: player, nested: true });
  }
  game.currentEffects.push({ cardId: `${JERJERROD_MADE}|${made}`, duration: "Phase", affectedPlayer: player });
}

/** Removes and returns the player's record of created tokens. */
export function takeJerjerrodRecord(game: GameState, player: PlayerId): string[] {
  const mine = (e: GameState["currentEffects"][number]) => e.cardId.startsWith(JERJERROD_MADE) && e.affectedPlayer === player;
  const made = game.currentEffects.filter(mine).map(e => e.cardId.slice(JERJERROD_MADE.length + 1));
  game.currentEffects = game.currentEffects.filter(e => !mine(e));
  return made;
}

export function repeatTokenCreation(game: GameState, player: PlayerId, made: string[], log: string[]): void {
  for (const entry of made) {
    const [kind, cardId, targetPlayId] = entry.split("|");
    if (kind === "unit") spawnToken(game, player, cardId, log);
    else if (kind === "credit") CreateCreditToken(game, player, log, "ASH_094");
    else {
      const target = [...game.player1.groundArena, ...game.player1.spaceArena, ...game.player2.groundArena, ...game.player2.spaceArena]
        .find(u => u.playId === targetPlayId);
      if (target) GiveTokenUpgrade(game, target, cardId, player);
    }
  }
}

function spawnToken(game: GameState, player: PlayerId, cardId: string, gameLog: string[]): Unit {
  const playId = String(game.nextPlayId++);
  MarkTokenCreated(game, player);
  recordForJerjerrod(game, player, `unit|${cardId}`);
  const unit = Unit.FromInterface({
    cardId,
    playId,
    owner: player,
    controller: player,
    // TWI_203 readies tokens specifically; HMW_234 readies every friendly unit that enters play.
    ready: tokensEnterReadyFor(game, player) || UnitsEnterPlayReady(game, player, cardId),
    damage: 0,
    upgrades: [],
    captives: [],
    numUses: 1,
    isClone: false,
  });
  const arena = (CardArena(cardId) ?? "Ground") as "Ground" | "Space";
  const pState = player === 1 ? game.player1 : game.player2;
  if (arena === "Ground") pState.groundArena.push(unit);
  else pState.spaceArena.push(unit);
  // A token unit enters play like any other — TS26_02 Anakin / TS26_04 Padmé count "units that
  // entered play this phase (including tokens and leaders)".
  RecordEnteredPlay(game, { fromPlayer: player, cardId, playId, reason: "token-created" }, gameLog);
  // "including token units" — HMW_171 Trap Field fires on tokens, which never reach addToArena.
  QueueUnitEnteredPlayReaction(game, unit);
  return unit;
}

export function CreateBattleDroid(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created Battle Droid token.`);
  } else {
    gameLog.push("Created Battle Droid token.");
  }

  return spawnToken(game, player, "TWI_T01", gameLog);
}

export function CreateCloneTrooper(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created Clone Trooper token.`);
  } else {
    gameLog.push("Created Clone Trooper token.");
  }

  return spawnToken(game, player, "TWI_T02", gameLog);
}

export function CreateTieFighter(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created TIE Fighter token.`);
  } else {
    gameLog.push("Created TIE Fighter token.");
  }

  return spawnToken(game, player, "JTL_T01", gameLog);
}

export function CreateXWing(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created X-Wing token.`);
  } else {
    gameLog.push("Created X-Wing token.");
  }

  return spawnToken(game, player, "JTL_T02", gameLog);
}

/** ASH_T01 Mandalorian token — Shielded, so it enters play with a Shield token attached. */
export function CreateMandalorianToken(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  const unit = spawnToken(game, player, "ASH_T01", gameLog);
  GiveTokenUpgrade(game, unit, SHIELD_TOKEN, player); // Shielded: its creator gives the Shield
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created Mandalorian token.`);
  } else {
    gameLog.push("Created Mandalorian token.");
  }
  return unit;
}

/** HMW_T03 Beast — a 3/3 Ground Creature token (HMW_010 Tarfful, Beast Lair, and friends). */
export function CreateBeast(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created a Beast token.`);
  } else {
    gameLog.push("Created a Beast token.");
  }

  return spawnToken(game, player, "HMW_T03", gameLog);
}

export function CreateSpy(gamestate: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): Unit {
  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created a Spy token.`);
  } else {
    gameLog.push("Created a Spy token.");
  }

  return spawnToken(gamestate, player, "SEC_T01", gameLog);
}

export const ADVANTAGE_TOKEN = "ASH_T02";

/**
 * Advantage (ASH_T02) — a token upgrade giving the attached unit +1/+0 with
 * "When attached unit's attack or defense ends: Defeat this upgrade." (CR 8.15)
 * Shared by every ASH card that says "give an Advantage token to a unit".
 */
export function GiveAdvantageTokens(
  game: GameState,
  target: UnitInterface,
  count: number,
  gameLog: string[],
  giver: PlayerId,
  fromCardId?: string,
): void {
  if (count <= 0) return;
  for (let i = 0; i < count; i++) GiveTokenUpgrade(game, target, ADVANTAGE_TOKEN, giver);
  const prefix = fromCardId ? `${CardTitle(fromCardId)}: ` : "";
  gameLog.push(`${prefix}gave ${count} Advantage token${count > 1 ? "s" : ""} to ${CardTitle(target.cardId)}.`);
}

/** The Experience token upgrade (+1/+1). */
const EXPERIENCE_TOKEN = "SOR_T01";
export const WEAKNESS_TOKEN = "HMW_T02";

/**
 * HMW_T02 Weakness — a −1/−1 UPGRADE token (HMW_003 Doctor Hemlock, and the rest of the HMW
 * Weakness cards). Attaches like an Experience token; the stat change needs no code here because
 * UpgradePowerOf / UpgradeHpOf already read the generated maps and −1 sums like any other upgrade.
 *
 * ⚠ Unlike every other token, this one can be LETHAL: it is the only upgrade in the engine that
 * LOWERS its host's HP, so a 1-HP unit dies the moment it is attached. Callers must sweep after
 * attaching — `sweepDeadUnits` — which is why this helper does not pretend to be fire-and-forget.
 */
export function GiveWeaknessToken(
  game: GameState,
  target: UnitInterface,
  gameLog: string[],
  giver: PlayerId,
  fromCardId?: string,
): void {
  GiveTokenUpgrade(game, target, WEAKNESS_TOKEN, giver);
  const prefix = fromCardId ? `${CardTitle(fromCardId)}: ` : "";
  gameLog.push(`${prefix}gave a Weakness token to ${CardTitle(target.cardId)}.`);
}

/** Units that do NOT already carry a Weakness token — Hemlock's leader-side target restriction. */
export function UnitsWithoutWeaknessToken(units: UnitInterface[]): UnitInterface[] {
  return units.filter(u => !(u.upgrades ?? []).some(x => x.cardId === WEAKNESS_TOKEN));
}

/**
 * Units carrying at least one TOKEN upgrade (Shield, Experience, Weakness, Advantage…) — HMW_015
 * Bossk's "a unit with a token upgrade on it". A non-token upgrade alone does not qualify.
 */
export function UnitsWithTokenUpgrade(units: UnitInterface[]): UnitInterface[] {
  return units.filter(u => (u.upgrades ?? []).some(x => IsTokenUpgrade(x.cardId)));
}

/**
 * Attaches `count` Experience tokens to `target`. The token is an upgrade owned and controlled by
 * whoever holds the unit, so a unit that changes hands carries its tokens with it.
 */
export function GiveExperienceTokens(
  game: GameState,
  target: UnitInterface,
  count: number,
  gameLog: string[],
  giver: PlayerId,
  fromCardId?: string,
): void {
  if (count <= 0) return;
  for (let i = 0; i < count; i++) GiveTokenUpgrade(game, target, EXPERIENCE_TOKEN, giver);
  const prefix = fromCardId ? `${CardTitle(fromCardId)}: ` : "";
  gameLog.push(`${prefix}gave ${count} Experience token${count > 1 ? "s" : ""} to ${CardTitle(target.cardId)}.`);
}

/**
 * The Advantage token's own ability: it is defeated once the unit it is attached to
 * finishes attacking or defending. Called at the end of an attack for the attacker and
 * (for unit attacks) the defender. Units that took no part in the attack keep theirs.
 */
export function DefeatAdvantageTokensAfterCombat(
  units: (UnitInterface | undefined | null)[],
  gameLog: string[],
): void {
  for (const unit of units) {
    if (!unit) continue;
    // ASH_149 Eviscerator: "Advantage tokens on friendly units lose all abilities" — they
    // are no longer defeated after combat for that controller's units.
    const eviscerator = GetUnitsForPlayer(unit.controller).some(
      u => u.cardId === "ASH_149" && !Unit.FromInterface(u).LostAbilities(),
    );
    if (eviscerator) continue;
    const before = unit.upgrades.length;
    unit.upgrades = unit.upgrades.filter(u => u.cardId !== ADVANTAGE_TOKEN);
    const defeated = before - unit.upgrades.length;
    const gs = GetGame()?.currentGameState;
    if (gs && defeated > 0) MarkUpgradeDefeated(gs, unit.controller as PlayerId);
    if (defeated > 0) {
      gameLog.push(`${defeated} Advantage token${defeated > 1 ? "s" : ""} on ${CardTitle(unit.cardId)} defeated after combat.`);
    }
  }
}

/**
 * Credit tokens are not units — they live as a counter in the controller's
 * supplemental state. While paying resources you may defeat any number of your
 * Credits, each granting a {1R} discount.
 */
/**
 * Defeats up to `count` of `player`'s Credit tokens as an ability's effect or cost (LAW_017 Han
 * Solo). Returns how many were actually defeated.
 */
export function DefeatCreditTokens(game: GameState, player: PlayerId, count: number, gameLog: string[], fromCardId: string): number {
  const pState = player === 1 ? game.player1 : game.player2;
  const defeated = Math.max(0, Math.min(count, pState.supplemental.creditTokens ?? 0));
  if (defeated === 0) return 0;
  pState.supplemental.creditTokens = (pState.supplemental.creditTokens ?? 0) - defeated;
  gameLog.push(`${CardTitle(fromCardId)}: defeated ${defeated} Credit token${defeated > 1 ? "s" : ""}.`);
  return defeated;
}

export function CreateCreditToken(game: GameState, player: PlayerId, gameLog: string[], fromCardId?: string): void {
  const pState = player === 1 ? game.player1 : game.player2;
  pState.supplemental.creditTokens = (pState.supplemental.creditTokens ?? 0) + 1;
  MarkTokenCreated(game, player);
  recordForJerjerrod(game, player, "credit");

  if (fromCardId) {
    gameLog.push(`${CardTitle(fromCardId)}: created a Credit token.`);
  } else {
    gameLog.push("Created a Credit token.");
  }
}
