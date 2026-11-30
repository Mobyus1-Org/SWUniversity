import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const { load, MARINE, CSF } = F;
const NUTE = Cards.units.hmw.nuteGunrayPerfectlyLegal;

// HMW_105 Nute Gunray — Perfectly Legal: Command/Villainy, cost 2, 2/2 Ground, unique.
//   "When Played: Each friendly unit (including this one) deals 1 damage to a different enemy unit."
// Reading: every friendly unit is matched with its OWN enemy unit — no enemy takes two pings.
// Darth Vader (Villainy) + a green (Command) base keep the cost at exactly 2.
function game(friendly: string[], enemy: { card: string; damage?: number; space?: boolean }[]) {
  let b = new GameStateBuilder()
    .MyBase(Cards.bases.common.green30HP).MyLeader(Cards.leaders.sor.darthVader)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 6)
    .WithCardInHandForPlayer(1, NUTE);
  for (const f of friendly) b = b.WithGroundUnitForPlayer(1, f);
  for (const e of enemy) b = e.space ? b.WithSpaceUnitForPlayer(2, e.card, true, e.damage ?? 0) : b.WithGroundUnitForPlayer(2, e.card, true, e.damage ?? 0);
  return load(b.Build());
}
const pings = (g: ReturnType<typeof load>) =>
  [...g.state.player2.groundArena, ...g.state.player2.spaceArena].map(u => u.damage);
type P = { type: string; fromPlayIds: string[]; sourcePlayId?: string };

describe("HMW_105 Nute Gunray — Perfectly Legal", () => {
  it("Nute alone: he deals 1 damage to one enemy unit", async () => {
    const g = game([], [{ card: CSF }, { card: CSF }]);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(pings(g)).toEqual([1, 0]);
    expect(F.prompt(g)).toBeNull();
  });

  it("each friendly unit gets its own prompt, and a target already chosen is not offered again", async () => {
    const g = game([MARINE, MARINE], [{ card: CSF }, { card: CSF }, { card: CSF }]);
    await F.playFromHand(g);
    const enemies = g.state.player2.groundArena.map(u => u.playId);
    expect((F.prompt(g) as P).fromPlayIds).toHaveLength(3);
    await F.pick(g, [enemies[0]]);
    const second = F.prompt(g) as P;
    expect(second.fromPlayIds).not.toContain(enemies[0]);
    expect(second.fromPlayIds).toHaveLength(2);
    await F.pick(g, [enemies[1]]);
    const third = F.prompt(g) as P;
    expect(third.fromPlayIds).toEqual([enemies[2]]);
    await F.pick(g, [enemies[2]]);
    expect(pings(g)).toEqual([1, 1, 1]);
    expect(F.prompt(g)).toBeNull();
  });

  it("three friendly units, one enemy: only ONE ping lands (no enemy takes two)", async () => {
    const g = game([MARINE, MARINE], [{ card: CSF }]);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(F.prompt(g)).toBeNull();
    expect(pings(g)).toEqual([1]);
  });

  it("fewer friendly units than enemies: the spare enemies are untouched", async () => {
    const g = game([MARINE], [{ card: CSF }, { card: CSF }, { card: CSF }]);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    await F.pick(g, [g.state.player2.groundArena[1].playId]);
    expect(F.prompt(g)).toBeNull();
    expect(pings(g)).toEqual([1, 1, 0]);
  });

  it("space units are both ping-givers and ping-targets", async () => {
    const g = game([], [{ card: F.XWING, space: true }]);
    g.state.player1.spaceArena.push({ cardId: F.XWING, playId: "@", owner: 1, controller: 1, ready: true, damage: 0, upgrades: [], captives: [], numUses: 0, isClone: false });
    await F.playFromHand(g);
    const first = F.prompt(g) as P;
    expect(first.fromPlayIds).toEqual([g.state.player2.spaceArena[0].playId]);
  });

  it("a 1-HP-remaining enemy is defeated by its ping", async () => {
    const g = game([], [{ card: CSF, damage: 6 }]);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("no enemy units: nothing to ping, no prompt, Nute still enters", async () => {
    const g = game([MARINE], []);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.groundArena.some(u => u.cardId === NUTE)).toBe(true);
  });

  it("friendly units take no damage", async () => {
    const g = game([MARINE], [{ card: CSF }, { card: CSF }]);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    await F.pick(g, [g.state.player2.groundArena[1].playId]);
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual([0, 0]);
  });
});
