import { expect } from "vitest";
import { GameTestAdapter } from "./game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../card-helpers";
import { Unit } from "@/server/engine/unit";

/** Shared fixtures for the Priority-queue card tests: a neutral board where P1 can afford anything. */
export function board(): GameStateBuilder {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP)
    .MyLeader(Cards.leaders.sor.directorKrennic)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 14)
    .FillResourcesForPlayer(2, Cards.units.sor.battlefieldMarine, 14)
    .WithActivePlayer(1);
}

export type Prompt = {
  type?: string;
  fromPlayIds?: string[];
  options?: { id: string; label: string }[];
  eligibleIndices?: number[];
  helperText?: string;
} | undefined;

export const prompt = (g: GameTestAdapter): Prompt => g.lastDispatchResponse?.resolutionNeeded as Prompt;

/** Answers a Target prompt with unit playIds. */
export const pick = (g: GameTestAdapter, player: 1 | 2, ...playIds: string[]) =>
  g.dispatchAsync(player, "choose-target", { targetPlayIds: playIds });

export const upgradeIds = (u: { upgrades: { cardId: string }[] }) => u.upgrades.map(x => x.cardId);
export const power = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).CurrentPower();
export const ids = (cards: { cardId: string }[]) => cards.map(c => c.cardId);

/** The cards offered by a pending DeckSearch prompt, as { tempId, cardId }. */
export const searchChoices = (g: GameTestAdapter) =>
  ((g.lastDispatchResponse?.resolutionNeeded as { choices?: { tempId: string; cardId: string }[] } | undefined)?.choices ?? []);

/** tempIds of the offered search cards with these cardIds (in offered order). */
export const searchIdsFor = (g: GameTestAdapter, ...cardIds: string[]) =>
  searchChoices(g).filter(c => cardIds.includes(c.cardId)).map(c => c.tempId);

/** The opponent-of-the-caster assigns indirect damage: [playId, damage] pairs, answered by `player`. */
export const assignIndirect = (g: GameTestAdapter, player: 1 | 2, ...assignments: [string, number][]) =>
  g.dispatchAsync(player, "choose-target", { spreadDamageAssignments: assignments.map(([playId, damage]) => ({ playId, damage })) });

/** Loads a built board into a fresh adapter. */
export function load(b: GameStateBuilder): GameTestAdapter {
  const g = new GameTestAdapter();
  g.loadNewState(b.Build());
  return g;
}

/** Declares an attack with `attackerPlayId` on a unit (by playId) or on `"base"` of the other player. */
export async function attack(g: GameTestAdapter, player: 1 | 2, attackerPlayId: string, target: string): Promise<GameTestAdapter> {
  await g.dispatchAsync(player, "initiate-attack", { playId: attackerPlayId });
  if (target === "base") return g.chooseBaseAsync(player, player === 1 ? 2 : 1);
  return pick(g, player, target);
}

export const yes = (g: GameTestAdapter, player: 1 | 2) => g.chooseOptionAsync(player, "Yes");
export const no = (g: GameTestAdapter, player: 1 | 2) => g.chooseOptionAsync(player, "No");

/** Gives (or removes) a player's Force token. */
export const setForce = (g: GameTestAdapter, player: 1 | 2, on = true) => {
  (player === 1 ? g.state.player1 : g.state.player2).supplemental.forceToken = on;
};

/** Declines a yes/no offer, first asserting it was really made (a decline with nothing pending is a silent no-op). */
export async function decline(g: GameTestAdapter, player: 1 | 2 = 1): Promise<void> {
  expect(prompt(g)?.type).toBe("Option");
  await no(g, player);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
}

/** Chooses nothing from an "up to N" selection, first asserting it was offered. */
export async function chooseNothing(g: GameTestAdapter, player: 1 | 2 = 1): Promise<void> {
  expect(prompt(g)?.type).toBe("Target");
  await pick(g, player);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
}
