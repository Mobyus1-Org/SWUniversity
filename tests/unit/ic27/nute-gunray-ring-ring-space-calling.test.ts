import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const NUTE = Cards.units.ic27.nuteGunrayRingRing;
const SEPARATIST = Cards.units.hmw.nuteGunrayPerfectlyLegal; // Separatist Official, 2/2

// IC27_013 Nute Gunray — Ring Ring, Space Calling: 1/4 Ground, Separatist. "Each other friendly
// Separatist unit gains Restore 1."
const restore = (g: ReturnType<typeof load>, i: number, side: 1 | 2 = 1) => {
  const u = (side === 1 ? g.state.player1 : g.state.player2).groundArena[i];
  return RestoreAmount(u.cardId, u.playId, side);
};

describe("IC27_013 Nute Gunray (Ring Ring, Space Calling)", () => {
  it("another friendly Separatist gains Restore 1 — and it heals the base when it attacks", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, NUTE).WithGroundUnitForPlayer(1, SEPARATIST).Build());
    expect(restore(g, 1)).toBe(1);
    await F.attackBase(g, 1);
    expect(g.state.player1.base.damage).toBe(10 - 1);
  });

  it("not Nute himself", () => {
    const g = load(board().WithGroundUnitForPlayer(1, NUTE).Build());
    expect(restore(g, 0)).toBe(0);
  });

  it("non-Separatist friendly units get nothing", () => {
    const g = load(board().WithGroundUnitForPlayer(1, NUTE).WithGroundUnitForPlayer(1, MARINE).Build());
    expect(restore(g, 1)).toBe(0);
  });

  it("enemy Separatists get nothing", () => {
    const g = load(board().WithGroundUnitForPlayer(1, NUTE).WithGroundUnitForPlayer(2, SEPARATIST).Build());
    expect(restore(g, 0, 2)).toBe(0);
  });
});
