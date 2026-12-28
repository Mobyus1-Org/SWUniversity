import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.upgrades.jtl.inDebtToCrimsonDawn;
const withUpgrade = () => F.board().WithGroundUnitForPlayer(1, MARINE, false).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)]);
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); await g.passResourceAsync(1); await g.passResourceAsync(2); };
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("JTL_192 In Debt to Crimson Dawn", () => {
  it("exhausts the unit again unless its controller pays 2", async () => {
    const g = F.load(withUpgrade());
    await regroup(g);
    await F.yes(g, 1);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(g.state.player1.resources.filter(r => !r.ready)).toHaveLength(2);
  });

  it("can be declined", async () => {
    const g = F.load(withUpgrade());
    await regroup(g);
    await F.decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
