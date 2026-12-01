import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
const { board, load, attackBase, pick, prompt, MARINE, CSF } = F;

// LAW_182 Weazel — Fighting Back: 2/3 Ground, cost 2. "On Attack: Another friendly unit gains Raid 2 for this phase."
const WEAZEL = Cards.units.law.weazelFightingBack;

describe("LAW_182 Weazel (Fighting Back)", () => {
  it("the chosen OTHER friendly unit gains Raid 2 for the phase", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, WEAZEL).WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 0);
    await pick(g, [g.state.player1.groundArena[1].playId]);
    const marine = g.state.player1.groundArena[1];
    expect(RaidAmount(MARINE, marine.playId, 1)).toBe(2);
  });

  it("the grant is real: that unit hits for +2 when it attacks", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, WEAZEL).WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 0);
    await pick(g, [g.state.player1.groundArena[1].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    await attackBase(g, 1);
    expect(g.state.player2.base.damage).toBe(10 + 2 + 5); // Weazel's 2, then Marine 3 + Raid 2
  });

  it("it's mandatory and can't be Weazel himself", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, WEAZEL).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF).Build());
    await attackBase(g, 0);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).not.toContain(g.state.player1.groundArena[0].playId);
    expect(ids).toHaveLength(2);
  });

  it("control: alone, there is no prompt", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, WEAZEL).Build());
    await attackBase(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("control: a unit that wasn't chosen has no Raid", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, WEAZEL).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF).Build());
    await attackBase(g, 0);
    await pick(g, [g.state.player1.groundArena[1].playId]);
    expect(RaidAmount(CSF, g.state.player1.groundArena[2].playId, 1)).toBe(0);
  });
});
