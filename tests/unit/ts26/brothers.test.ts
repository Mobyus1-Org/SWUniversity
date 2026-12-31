import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { GameTestAdapter } from "../game-test-adapter";
import * as F from "../priority-fixtures";

// TS26_59 Brothers (Event, cost 3, Command)
// "Attack with up to 2 unique units (one at a time). Prevent all combat damage that would be dealt
//  to each of them for these attacks."

const BROTHERS = Cards.events.ts26.brothers;
const DODONNA = Cards.units.sor.generalDodonna; // unique 4/4
const VEERS = Cards.units.sor.generalVeers; // unique 3/3
const MARINE = Cards.units.sor.battlefieldMarine; // not unique
const RED_FIVE = Cards.units.jtl.redFive; // unique 3/4 Space — On Attack: may deal 2 to a damaged unit
const CSF = Cards.units.sor.consularSecurityForce; // 3/7
const PATROL = Cards.units.sor.systemPatrolCraft; // 3/4 Space

function board() {
  const b = F.board().WithCardInHandForPlayer(1, BROTHERS);
  for (let i = 0; i < 4; i++) b.WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE);
  return b;
}

const ground = (g: GameTestAdapter, player: 1 | 2) => (player === 1 ? g.state.player1 : g.state.player2).groundArena;
const space = (g: GameTestAdapter, player: 1 | 2) => (player === 1 ? g.state.player1 : g.state.player2).spaceArena;
type Pick = { type?: string; fromPlayIds?: string[]; optional?: boolean };
const prompt = (g: GameTestAdapter) => F.prompt(g) as Pick | undefined;
const offered = (g: GameTestAdapter) => [...(prompt(g)?.fromPlayIds ?? [])].sort();
const play = (g: GameTestAdapter) => g.playCardFromHandAsync(1, 0);
const pass = (g: GameTestAdapter, player: 1 | 2) => g.dispatchAsync(player, "pass-action", {});

/** Picks a Brothers attacker and its target (a playId, or "base"). */
async function attackWith(g: GameTestAdapter, attacker: string, target: string) {
  await F.pick(g, 1, attacker);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
  if (target === "base") await g.chooseBaseAsync(1, 2);
  else await F.pick(g, 1, target);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
}

/** Ends the round and brings the turn back to Player 1. */
async function nextRound(g: GameTestAdapter) {
  await pass(g, g.state.activePlayer as 1 | 2);
  await pass(g, g.state.activePlayer as 1 | 2);
  await g.dispatchAsync(1, "pass-resource", {});
  await g.dispatchAsync(2, "pass-resource", {});
  if (g.state.activePlayer === 2) await pass(g, 2);
}

describe("TS26_59 Brothers", () => {
  it("offers your ready unique units, a deployed leader among them, and may be declined", async () => {
    const g = F.load(board()
      .MyLeader(Cards.leaders.sor.sabineWren, true, true, true)
      .WithGroundUnitForPlayer(1, Cards.leaders.sor.sabineWren)
      .WithGroundUnitForPlayer(1, DODONNA)
      .WithGroundUnitForPlayer(1, VEERS, false)
      .WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, VEERS));
    await play(g);
    expect(offered(g)).toEqual([ground(g, 1)[0].playId, ground(g, 1)[1].playId].sort());
    expect(prompt(g)?.optional).toBe(true);
  });

  it("attacks with two units, one at a time, and neither takes combat damage", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, DODONNA)
      .WithGroundUnitForPlayer(1, VEERS)
      .WithGroundUnitForPlayer(2, CSF)
      .WithGroundUnitForPlayer(2, CSF));
    const [dodonna, veers] = ground(g, 1).map(u => u.playId);
    const [first, second] = ground(g, 2).map(u => u.playId);
    await play(g);
    await attackWith(g, dodonna, first);
    expect(offered(g)).toEqual([veers]);
    await attackWith(g, veers, second);

    expect(ground(g, 1).map(u => u.damage)).toEqual([0, 0]);
    expect(ground(g, 2).map(u => u.damage)).toEqual([4, 3]);
    expect(prompt(g)).toBeUndefined();
    expect(g.state.activePlayer).toBe(2);
  });

  it("may stop after one attack", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, DODONNA).WithGroundUnitForPlayer(1, VEERS).WithGroundUnitForPlayer(2, CSF));
    await play(g);
    await attackWith(g, ground(g, 1)[0].playId, ground(g, 2)[0].playId);
    expect(prompt(g)?.optional).toBe(true);
    await F.pick(g, 1);

    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
    expect(ground(g, 1)[1].ready).toBe(true);
    expect(prompt(g)).toBeUndefined();
    expect(g.state.activePlayer).toBe(2);
  });

  it("may attack with none", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, DODONNA).WithGroundUnitForPlayer(2, CSF));
    await play(g);
    await F.pick(g, 1);

    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
    expect(ground(g, 1)[0].ready).toBe(true);
    expect(F.ids(g.state.player1.discard)).toEqual([BROTHERS]);
    expect(g.state.activePlayer).toBe(2);
  });

  it("asks nothing with no unique unit", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await play(g);
    expect(prompt(g)).toBeUndefined();
    expect(F.ids(g.state.player1.discard)).toEqual([BROTHERS]);
  });

  it("protects only for those attacks", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, DODONNA).WithGroundUnitForPlayer(2, CSF));
    await play(g);
    await attackWith(g, ground(g, 1)[0].playId, ground(g, 2)[0].playId);
    await nextRound(g);
    await F.attack(g, 1, ground(g, 1)[0].playId, ground(g, 2)[0].playId);
    expect(ground(g, 1)[0].damage).toBe(3);
  });

  it("does not stop ability damage during the attack", async () => {
    const g = F.load(board().WithSpaceUnitForPlayer(1, RED_FIVE, true, 1).WithSpaceUnitForPlayer(2, PATROL));
    await play(g);
    await attackWith(g, space(g, 1)[0].playId, space(g, 2)[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, space(g, 1)[0].playId);
    expect(space(g, 1)[0].damage).toBe(3); // 1 already, 2 from itself, nothing from the counter-attack
  });

  it("still offers the second attack, and drops the protection, when the defender dies before combat", async () => {
    const g = F.load(board()
      .WithSpaceUnitForPlayer(1, RED_FIVE)
      .WithGroundUnitForPlayer(1, DODONNA)
      .WithSpaceUnitForPlayer(2, PATROL, true, 2)
      .WithSpaceUnitForPlayer(2, PATROL));
    await play(g);
    const doomed = space(g, 2)[0].playId;
    await attackWith(g, space(g, 1)[0].playId, doomed);
    await F.yes(g, 1);
    await F.pick(g, 1, doomed);

    expect(space(g, 2)).toHaveLength(1);
    expect(offered(g)).toEqual([ground(g, 1)[0].playId]);
    await F.pick(g, 1);
    await nextRound(g);
    await F.attack(g, 1, space(g, 1)[0].playId, space(g, 2)[0].playId);
    expect(space(g, 1)[0].damage).toBe(3);
  });

  it("does not offer the first attacker again, even if it readied itself", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, DODONNA).WithGroundUnitForPlayer(1, VEERS).WithGroundUnitForPlayer(2, CSF));
    const dodonna = ground(g, 1)[0].playId;
    await play(g);
    g.state.currentEffects.push({ cardId: "JTL_157_ready", duration: "ForAttack", affectedPlayer: 1, targetPlayId: dodonna });
    await attackWith(g, dodonna, ground(g, 2)[0].playId);
    expect(ground(g, 1)[0].ready).toBe(true);
    expect(offered(g)).toEqual([ground(g, 1)[1].playId]);
  });
});
