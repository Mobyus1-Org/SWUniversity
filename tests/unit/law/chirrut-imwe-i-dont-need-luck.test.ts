import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
const { board, load, attackBase, attackUnit, pick, prompt, MARINE, CSF } = F;

// LAW_046 Chirrut Îmwe — I Don't Need Luck: 8/6 Ground, cost 6. "Saboteur. When Attack Ends: If this unit
// dealt combat damage to a base, you may heal 4 damage from another unit."
const CHIRRUT = Cards.units.law.chirrutImweLaw;

describe("LAW_046 Chirrut Îmwe (I Don't Need Luck)", () => {
  it("after damaging a base, may heal 4 from ANOTHER unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIRRUT).WithGroundUnitForPlayer(1, CSF).Build());
    g.state.player1.groundArena[1].damage = 6;
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[1].playId]);
    expect(g.state.player1.groundArena[1].damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(18);
  });

  it("the heal may go to an enemy unit as well (any other unit)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIRRUT).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].damage = 5;
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("declining heals nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIRRUT).WithGroundUnitForPlayer(1, CSF).Build());
    g.state.player1.groundArena[1].damage = 6;
    await attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena[1].damage).toBe(6);
  });

  it("control: attacking a UNIT (no base damage) gives no offer", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIRRUT).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player1.groundArena[1].damage = 6;
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(prompt(g)).toBeNull();
  });

  it("he can't heal himself ('another unit'), so with only himself damaged there's no offer", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIRRUT).Build());
    g.state.player1.groundArena[0].damage = 3;
    await attackBase(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("Saboteur is registered", () => {
    expect(HasSaboteur(CHIRRUT)).toBe(true);
  });
});
