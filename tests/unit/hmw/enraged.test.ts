import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const ENRAGED = Cards.upgrades.hmw.enraged;

// HMW_190 Enraged — Aggression, cost 2, +1/+1 Innate. "Attached unit gains Raid 2."
describe("HMW_190 Enraged", () => {
  it("the attached unit gains Raid 2", () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(ENRAGED, 1)]).Build());
    const u = g.state.player1.groundArena[0];
    expect(RaidAmount(MARINE, u.playId, 1)).toBe(2);
  });

  it("control: the same unit without the upgrade has no Raid", () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).Build());
    expect(RaidAmount(MARINE, g.state.player1.groundArena[0].playId, 1)).toBe(0);
  });

  it("attacking the base: 3 power + 1 (stat) + 2 (Raid) = 6", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(ENRAGED, 1)]).Build());
    const before = g.state.player2.base.damage;
    await F.attackBase(g, 0);
    expect(g.state.player2.base.damage - before).toBe(6);
  });

  it("stacks with a printed Raid", () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.hmw.captainTarpals).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(ENRAGED, 1)]).Build());
    const u = g.state.player1.groundArena[0];
    expect(RaidAmount(u.cardId, u.playId, 1)).toBe(4);
  });

  it("only the attached unit has it", () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(ENRAGED, 1)]).Build());
    expect(RaidAmount(MARINE, g.state.player1.groundArena[1].playId, 1)).toBe(0);
  });
});
