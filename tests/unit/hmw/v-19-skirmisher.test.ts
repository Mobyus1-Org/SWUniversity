import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, MARINE } = F;
const V19 = Cards.units.hmw.v19Skirmisher;

const sentinel = (g: ReturnType<typeof load>) => {
  const u = g.state.player1.spaceArena.find(x => x.cardId === V19)!;
  return HasSentinel(u.cardId, u.playId, 1);
};

// HMW_137 V-19 Skirmisher: "While you control 3 or more units, this unit gains Sentinel."
describe("HMW_137 V-19 Skirmisher", () => {
  it("has no Sentinel alone, or with just one other unit", () => {
    expect(sentinel(load(board().WithSpaceUnitForPlayer(1, V19).Build()))).toBe(false);
    expect(sentinel(load(board().WithSpaceUnitForPlayer(1, V19).WithGroundUnitForPlayer(1, MARINE).Build()))).toBe(false);
  });

  it("gains Sentinel at 3 units — itself counts, and so does a unit in the other arena", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, V19).WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(1, F.XWING).Build());
    expect(sentinel(g)).toBe(true);
  });

  it("tokens count as units", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, V19).WithGroundUnitForPlayer(1, Cards.units.token.beast).WithGroundUnitForPlayer(1, Cards.units.token.beast).Build());
    expect(sentinel(g)).toBe(true);
  });

  it("enemy units do not count", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, V19).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(sentinel(g)).toBe(false);
  });

  it("the Sentinel is real: an enemy attacker must target it", async () => {
    const g = load(board().WithActivePlayer(2)
      .WithSpaceUnitForPlayer(1, V19).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE)
      .WithSpaceUnitForPlayer(2, F.XWING).Build());
    await g.attackWithSpaceUnitAsync(2, 0);
    const res = F.prompt(g) as { fromPlayIds?: string[]; baseTargetPlayers?: number[] } | null;
    expect(res?.fromPlayIds).toEqual([g.state.player1.spaceArena.find(u => u.cardId === V19)!.playId]);
    expect(res?.baseTargetPlayers ?? []).toEqual([]);
  });
});
