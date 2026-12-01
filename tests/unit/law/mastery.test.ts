import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HostDependentUpgradeCost } from "@/server/engine/card-playability";
const { board, load, power, hp, MARINE } = F;

// LAW_129 Mastery — Upgrade, cost 4, +3/+3. "This upgrade costs 1 resource less to play on a unique unit."
const MASTERY = Cards.upgrades.law.mastery;
const UNIQUE = Cards.units.law.finnLookingCloser; // unique, 6/5

const spend = async (g: ReturnType<typeof load>) => {
  const before = g.state.player1.resources.filter(r => !r.ready).length;
  await g.playCardFromHandAsync(1, 0);
  await g.chooseGroundUnitAsync(1, 0);
  return g.state.player1.resources.filter(r => !r.ready).length - before;
};

describe("LAW_129 Mastery", () => {
  it("gives +3/+3 to its host", async () => {
    const g = load(board().WithCardInHandForPlayer(1, MASTERY).WithGroundUnitForPlayer(1, MARINE).Build());
    await spend(g);
    expect(power(g.state.player1.groundArena[0])).toBe(6);
    expect(hp(g.state.player1.groundArena[0])).toBe(6);
  });

  it("costs 1 LESS on a unique unit", async () => {
    const plain = await spend(load(board().WithCardInHandForPlayer(1, MASTERY).WithGroundUnitForPlayer(1, MARINE).Build()));
    const unique = await spend(load(board().WithCardInHandForPlayer(1, MASTERY).WithGroundUnitForPlayer(1, UNIQUE).Build()));
    expect(plain - unique).toBe(1);
  });

  it("the waiver lists exactly the unique hosts", () => {
    const g = load(board().WithCardInHandForPlayer(1, MASTERY).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, UNIQUE).Build());
    const info = HostDependentUpgradeCost(g.state, 1, MASTERY);
    expect(info?.waivedHostPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
    expect(info!.full - info!.waived).toBe(1);
  });

  it("with only non-unique hosts there is no host-dependent cost at all", () => {
    const g = load(board().WithCardInHandForPlayer(1, MASTERY).WithGroundUnitForPlayer(1, MARINE).Build());
    expect(HostDependentUpgradeCost(g.state, 1, MASTERY)).toBeNull();
  });
});
