import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
const { board, load, attackBase, pick, prompt, CSF, XWING } = F;

// LAW_064 Zuckuss — Dangerous: 3/5 Ground, cost 4. "Saboteur. On Attack: If you control another Bounty
// Hunter unit, you may deal damage equal to this unit's power to a ground unit."
const ZUCK = Cards.units.law.zuckussDangerous;
const HUNTER = Cards.units.law.highsinger; // 4/2 Droid / Bounty Hunter

describe("LAW_064 Zuckuss (Dangerous)", () => {
  it("with another Bounty Hunter, deals damage equal to his power (3) to a ground unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ZUCK).WithGroundUnitForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("reads LIVE power: a +2/+0 buff makes it 5", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ZUCK).WithGroundUnitForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.currentEffects.push({ cardId: "SOR_124", duration: "Phase", affectedPlayer: 1, targetPlayId: g.state.player1.groundArena[0].playId });
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(5);
  });

  it("declining deals nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ZUCK).WithGroundUnitForPlayer(1, HUNTER).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("control: without ANOTHER Bounty Hunter (he doesn't count himself) there is no prompt", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ZUCK).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("the target must be a GROUND unit — space units are not offered", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ZUCK).WithGroundUnitForPlayer(1, HUNTER).WithSpaceUnitForPlayer(2, XWING).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).not.toContain(g.state.player2.spaceArena[0].playId);
    expect(ids).toHaveLength(2); // Zuckuss and the Bounty Hunter — friendly ground units are fair game
  });

  it("Saboteur is registered", () => {
    expect(HasSaboteur(ZUCK)).toBe(true);
  });
});
