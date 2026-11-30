import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
const { load, MARINE } = F;
const PHEE = Cards.units.hmw.pheeGenoa;
const SABINE = Cards.leaders.sor.sabineWren; // P2's leader — deploys for its printed cost

// HMW_214 Phee Genoa — Liberator of Ancient Wonders: Cunning/Heroism, cost 4, 5/4 Ground, unique.
//   "Hidden / When an enemy leader deploys: Its controller may pay 2 resources. If they don't,
//    exhaust that leader."
function game(opts: { phee?: boolean; p2Resources: number; p2Exhausted?: number; pheeSide?: 1 | 2 }) {
  let b = new GameStateBuilder()
    .MyBase(Cards.bases.common.yellow30HP).MyLeader(Cards.leaders.sor.lukeSkywalker)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(SABINE)
    .WithActivePlayer(2).FillResourcesForPlayer(1, MARINE, 8).FillResourcesForPlayer(2, MARINE, opts.p2Resources - (opts.p2Exhausted ?? 0))
    .FillResourcesForPlayer(2, MARINE, opts.p2Exhausted ?? 0, false);
  if (opts.phee !== false) b = b.WithGroundUnitForPlayer(opts.pheeSide ?? 1, PHEE);
  return load(b.Build());
}
const exhausted = (g: ReturnType<typeof load>, p: 1 | 2) =>
  (p === 1 ? g.state.player1 : g.state.player2).resources.filter(r => !r.ready).length;
const leaderUnit = (g: ReturnType<typeof load>) => g.state.player2.groundArena.find(u => u.cardId === SABINE)!;

describe("HMW_214 Phee Genoa", () => {
  it("has Hidden", () => {
    const g = game({ p2Resources: 12 });
    expect(HasHidden(PHEE, g.state.player1.groundArena[0].playId, 1)).toBe(true);
  });

  it("an enemy leader deploying offers its controller the 2-resource payment", async () => {
    const g = game({ p2Resources: 12 });
    await g.deployLeaderAsync(2);
    expect(leaderUnit(g)).toBeDefined();
    expect(F.prompt(g)?.type).toBe("Option");
    // The leader's CONTROLLER chooses (P2 answers in the next tests), not Phee's controller.
  });

  it("paying 2 resources keeps the leader ready", async () => {
    const g = game({ p2Resources: 12 });
    await g.deployLeaderAsync(2);
    const before = exhausted(g, 2);
    await g.chooseYesAsync(2);
    expect(exhausted(g, 2) - before).toBe(2);
    expect(leaderUnit(g).ready).toBe(true);
  });

  it("declining exhausts the deployed leader", async () => {
    const g = game({ p2Resources: 12 });
    await g.deployLeaderAsync(2);
    const before = exhausted(g, 2);
    await g.chooseNoAsync(2);
    expect(exhausted(g, 2)).toBe(before);
    expect(leaderUnit(g).ready).toBe(false);
  });

  it("with fewer than 2 READY resources there is no choice: the leader is exhausted", async () => {
    // Deploying is an Epic Action that costs nothing (it needs 4 resources controlled), so the
    // payment is the only thing that could spend them — and only ready ones can.
    const g = game({ p2Resources: 4, p2Exhausted: 3 });
    await g.deployLeaderAsync(2);
    expect(g.state.player2.resources.filter(r => r.ready).length).toBe(1);
    expect(F.prompt(g)).toBeNull();
    expect(leaderUnit(g).ready).toBe(false);
  });

  it("control: with no Phee on the board the leader deploys ready and nothing is asked", async () => {
    const g = game({ phee: false, p2Resources: 12 });
    await g.deployLeaderAsync(2);
    expect(F.prompt(g)).toBeNull();
    expect(leaderUnit(g).ready).toBe(true);
  });

  it("only ENEMY leaders: a Phee on the deploying player's own side does nothing", async () => {
    const g = game({ pheeSide: 2, p2Resources: 12 });
    await g.deployLeaderAsync(2);
    expect(F.prompt(g)).toBeNull();
    expect(leaderUnit(g).ready).toBe(true);
  });
});
