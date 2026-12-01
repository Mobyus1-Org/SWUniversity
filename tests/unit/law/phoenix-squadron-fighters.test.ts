import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { playCost } from "@/server/engine/card-playability";
const { board, load, MARINE, CSF } = F;

// LAW_110 Phoenix Squadron Fighters — 6/6 Space, cost 8. "This unit costs 1 resource less to play for each
// friendly damaged unit."
const PHOENIX = Cards.units.law.phoenixSquadronFighters;
const cost = (g: ReturnType<typeof load>) => playCost(g.state, 1, PHOENIX);

describe("LAW_110 Phoenix Squadron Fighters", () => {
  it("costs 1 less per friendly DAMAGED unit", () => {
    const g = load(board().WithCardInHandForPlayer(1, PHOENIX).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF).Build());
    const base = cost(g);
    g.state.player1.groundArena[0].damage = 1;
    expect(cost(g)).toBe(base - 1);
    g.state.player1.groundArena[1].damage = 2;
    expect(cost(g)).toBe(base - 2);
  });

  it("undamaged units don't count", () => {
    const g = load(board().WithCardInHandForPlayer(1, PHOENIX).WithGroundUnitForPlayer(1, MARINE).Build());
    const base = cost(g);
    expect(base).toBeGreaterThanOrEqual(8);
  });

  it("the opponent's damaged units don't count", () => {
    const g = load(board().WithCardInHandForPlayer(1, PHOENIX).WithGroundUnitForPlayer(2, CSF).Build());
    const base = cost(g);
    g.state.player2.groundArena[0].damage = 3;
    expect(cost(g)).toBe(base);
  });

  it("the discount is really paid: playing it with 2 damaged friendly units spends 2 fewer resources", async () => {
    const mk = (damaged: number) => {
      let b = board().WithCardInHandForPlayer(1, PHOENIX);
      for (let i = 0; i < damaged; i++) b = b.WithGroundUnitForPlayer(1, CSF);
      const g = load(b.Build());
      for (let i = 0; i < damaged; i++) g.state.player1.groundArena[i].damage = 1;
      return g;
    };
    const spent = async (g: ReturnType<typeof load>) => {
      const before = g.state.player1.resources.filter(r => !r.ready).length;
      await F.playFromHand(g, 0);
      return g.state.player1.resources.filter(r => !r.ready).length - before;
    };
    const none = await spent(mk(0));
    const two = await spent(mk(2));
    expect(none - two).toBe(2);
  });
});
