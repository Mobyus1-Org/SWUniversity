import { describe, it, expect } from "vitest";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { load, MARINE } = F;
const SHAAKS = Cards.units.hmw.lakesideShaaks;

// HMW_228 Lakeside Shaaks — Cunning, cost 4, 4/4 Ground. "When Played: Ready a friendly resource."
// A yellow (Cunning) base keeps the cost at exactly 4 so the resource arithmetic below is exact.
const board = () => new GameStateBuilder()
  .MyBase(Cards.bases.common.yellow30HP).MyLeader(Cards.leaders.sor.hanSolo)
  .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
  .WithActivePlayer(1);
const ready = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => r.ready).length;
const exhausted = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;

describe("HMW_228 Lakeside Shaaks — When Played", () => {
  it("readies one friendly resource after the cost is paid", async () => {
    const g = load(board().FillResourcesForPlayer(1, MARINE, 6).WithCardInHandForPlayer(1, SHAAKS).Build());
    await F.playFromHand(g);
    // 6 ready − 4 paid = 2, then the When Played readies one.
    expect(ready(g)).toBe(3);
    expect(exhausted(g)).toBe(3);
    expect(g.state.player1.groundArena.map(u => u.cardId)).toEqual([SHAAKS]);
  });

  it("readies only ONE even with several exhausted", async () => {
    const g = load(board().FillResourcesForPlayer(1, MARINE, 5).FillResourcesForPlayer(1, MARINE, 3, false)
      .WithCardInHandForPlayer(1, SHAAKS).Build());
    await F.playFromHand(g);
    expect(ready(g)).toBe(5 - 4 + 1);
  });

  it("with exactly 4 resources, the paid resources are readied back one at a time (one)", async () => {
    const g = load(board().FillResourcesForPlayer(1, MARINE, 4).WithCardInHandForPlayer(1, SHAAKS).Build());
    await F.playFromHand(g);
    expect(ready(g)).toBe(1);
  });

  it("never touches the opponent's resources", async () => {
    const g = load(board().FillResourcesForPlayer(1, MARINE, 6).FillResourcesForPlayer(2, MARINE, 3, false)
      .WithCardInHandForPlayer(1, SHAAKS).Build());
    await F.playFromHand(g);
    expect(g.state.player2.resources.filter(r => r.ready)).toHaveLength(0);
  });
});
