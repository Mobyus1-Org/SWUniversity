import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const STRAT = Cards.events.hmw.familiarStrategem;
const GUNGAN = Cards.units.hmw.grandArmyMarine; // Gungan Trooper — shares Trooper with the Marine

// HMW_266 Familiar Strategem — Heroism, cost 1, Event. "Attack with a unit. If it shares a Trait
// with another friendly unit, it gets +2/+0 for this attack." Luke (Heroism) keeps the cost at 1.
const game = (...friendly: string[]) => {
  let b = board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, STRAT);
  for (const f of friendly) b = b.WithGroundUnitForPlayer(1, f);
  return load(b.Build());
};
const strike = async (g: ReturnType<typeof game>, idx: number) => {
  await F.playFromHand(g);
  await F.pick(g, [g.state.player1.groundArena[idx].playId]);
  await g.chooseBaseAsync(1, 2);
};

describe("HMW_266 Familiar Strategem", () => {
  it("a unit sharing a Trait with another friendly unit gets +2/+0 for the attack (Marine 3 → 5)", async () => {
    const g = game(MARINE, GUNGAN); // both Troopers
    await strike(g, 0);
    expect(g.state.player2.base.damage).toBe(10 + 5);
  });

  it("no shared Trait: a plain attack (3)", async () => {
    const g = game(MARINE, Cards.units.hmw.adamantEwoks);
    await strike(g, 0);
    expect(g.state.player2.base.damage).toBe(10 + 3);
  });

  it("alone: no other friendly unit to share with — a plain attack", async () => {
    const g = game(MARINE);
    await strike(g, 0);
    expect(g.state.player2.base.damage).toBe(10 + 3);
  });

  it("the bonus is for THIS attack only", async () => {
    const g = game(MARINE, GUNGAN);
    await strike(g, 0);
    expect(F.power(g.state.player1.groundArena[0])).toBe(3);
  });

  it("only ready units can be chosen to attack", async () => {
    const g = load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, STRAT)
      .WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(1, GUNGAN).Build());
    await F.playFromHand(g);
    const p = F.prompt(g) as { fromPlayIds: string[] };
    expect(p.fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
  });
});
