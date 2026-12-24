import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper

describe("SEC_045 Senator Chuchi", () => {
  it("has Restore 1", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithGroundUnitForPlayer(1, Cards.units.sec.senatorChuchi));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(4);
  });
  it("gives another friendly Official unit Restore 2 on attack", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 10)
      .WithGroundUnitForPlayer(1, Cards.units.sec.senatorChuchi).WithGroundUnitForPlayer(1, Cards.units.sec.directorKrennic)
      .WithGroundUnitForPlayer(1, MARINE));
    const [chuchi, official] = g.state.player1.groundArena.map(u => u.playId);
    await attack(g, 1, chuchi, "base");
    const res = g.lastDispatchResponse?.resolutionNeeded as { fromPlayIds?: string[] } | undefined;
    if (res?.fromPlayIds) {
      expect(res.fromPlayIds).toEqual([official]);
      await g.dispatchAsync(1, "choose-target", { targetPlayIds: [official] });
    }
    await g.dispatchAsync(2, "pass-action", {});
    await attack(g, 1, official, "base");
    expect(g.state.player1.base.damage).toBe(10 - 1 - 2);
  });
});
