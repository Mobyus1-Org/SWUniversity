import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, GUNGAN } = F;
const RESONATE = Cards.events.hmw.resonate;
const LUKE = Cards.leaders.sor.lukeSkywalker; // Force, Rebel — Vigilance/Heroism

// HMW_098 Resonate — Vigilance, cost 1, Event. "If a friendly non-leader unit shares a Trait with a
// friendly leader, heal 4 damage from a unit or base." Luke is Vigilance, so the cost is exactly 1.
const game = (...units: string[]) => {
  let b = board(LUKE).WithCardInHandForPlayer(1, RESONATE);
  for (const u of units) b = b.WithGroundUnitForPlayer(1, u, true, 6);
  return load(b.Build());
};

describe("HMW_098 Resonate", () => {
  it("shared trait (Marine is a Rebel, so is Luke): heals 4 from a base", async () => {
    const g = game(MARINE);
    await F.playFromHand(g);
    await F.pick(g, ["player1.base"]);
    expect(g.state.player1.base.damage).toBe(10 - 4);
  });

  it("…or from a unit, either side", async () => {
    const g = game(MARINE);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
  });

  it("…or from the ENEMY base", async () => {
    const g = game(MARINE);
    await F.playFromHand(g);
    await F.pick(g, ["player2.base"]);
    expect(g.state.player2.base.damage).toBe(6);
  });

  it("heals at most what is there (never below 0)", async () => {
    const g = load(board(LUKE).WithCardInHandForPlayer(1, RESONATE).WithGroundUnitForPlayer(1, MARINE, true, 1).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });

  it("no shared trait (a Gungan Trooper vs Force/Rebel): no heal, no prompt", async () => {
    const g = game(GUNGAN);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.base.damage).toBe(10);
    expect(g.state.player1.groundArena[0].damage).toBe(6);
    expect(g.state.player1.discard.map(c => c.cardId)).toContain(RESONATE); // the event still resolved
  });

  it("no units at all: nothing to compare, no heal", async () => {
    const g = game();
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.base.damage).toBe(10);
  });

  it("an ENEMY unit sharing the trait does not count", async () => {
    const g = load(board(LUKE).WithCardInHandForPlayer(1, RESONATE).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
