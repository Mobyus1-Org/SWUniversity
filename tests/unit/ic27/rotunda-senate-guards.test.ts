import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load } = F;
const GUARDS = Cards.units.ic27.rotundaSenateGuards;

// IC27_050 Rotunda Senate Guards (reprint of SEC_063): "While this unit is undamaged, it gains Sentinel."
describe("IC27_050 Rotunda Senate Guards", () => {
  it("has Sentinel while undamaged", () => {
    const g = load(board().WithGroundUnitForPlayer(1, GUARDS).Build());
    const u = g.state.player1.groundArena[0];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(true);
  });

  it("loses Sentinel once damaged", () => {
    const g = load(board().WithGroundUnitForPlayer(1, GUARDS, true, 1).Build());
    const u = g.state.player1.groundArena[0];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(false);
  });

  it("the Sentinel forces an enemy attacker onto it", async () => {
    const g = load(board().WithActivePlayer(2).WithGroundUnitForPlayer(1, GUARDS).WithGroundUnitForPlayer(2, F.MARINE).Build());
    await g.attackWithGroundUnitAsync(2, 0);
    const res = F.prompt(g) as { fromPlayIds?: string[]; baseTargetPlayers?: number[] } | null;
    expect(res?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    expect(res?.baseTargetPlayers ?? []).not.toContain(1);
  });
});
