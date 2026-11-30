import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import * as F from "../shd/scan-fixtures";
const { board, load, XP } = F;
const FINN = Cards.units.ic27.finnStandAndFight;

// IC27_037 Finn — Stand and Fight: 4/5 Ground. "Sentinel / While this unit is upgraded, he gains
// Restore 2."
describe("IC27_037 Finn", () => {
  it("has Sentinel", () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).Build());
    expect(HasSentinel(FINN, g.state.player1.groundArena[0].playId, 1)).toBe(true);
  });

  it("un-upgraded: no Restore", () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).Build());
    expect(RestoreAmount(FINN, g.state.player1.groundArena[0].playId, 1)).toBe(0);
  });

  it("upgraded (even by a token): Restore 2, healing the base when he attacks", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(XP, 1)]).Build());
    expect(RestoreAmount(FINN, g.state.player1.groundArena[0].playId, 1)).toBe(2);
    await F.attackBase(g, 0);
    expect(g.state.player1.base.damage).toBe(10 - 2);
  });

  it("it is a WHILE, not per upgrade: two upgrades still give Restore 2", () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(XP, 1), F.up(F.SHIELD, 1)]).Build());
    expect(RestoreAmount(FINN, g.state.player1.groundArena[0].playId, 1)).toBe(2);
  });
});
