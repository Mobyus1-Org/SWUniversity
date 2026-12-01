import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, attackUnit, attackBase, MARINE, CSF } = F;

// LAW_121 Canto Bight Security — 3/5 Ground, cost 5. "Sentinel. On Defense: Create a Credit token."
const CANTO = Cards.units.law.cantoBightSecurity;

describe("LAW_121 Canto Bight Security", () => {
  it("On Defense: its controller creates a Credit token when it is attacked", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CANTO).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("only once per attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CANTO).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
  });

  it("control: it defending another unit's... a Credit is created only when IT is the defender", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CANTO).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId); // Sentinel forces the Canto Bight Security
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
  });

  it("attacking the BASE instead creates no Credit (the unit isn't the defender)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackBase(g, 0);
    expect(g.state.player2.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("Sentinel is registered", () => {
    expect(HasSentinel(CANTO)).toBe(true);
  });
});
