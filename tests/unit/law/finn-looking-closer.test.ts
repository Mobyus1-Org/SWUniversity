import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
const { board, load, attackBase, pick, prompt, count, SHIELD, MARINE } = F;

// LAW_095 Finn — Looking Closer: 6/5 Ground, cost 6. "Ambush. On Attack: You may give a Shield token to a
// non-unique unit."
const FINN = Cards.units.law.finnLookingCloser;

describe("LAW_095 Finn (Looking Closer)", () => {
  it("On Attack: Shields the chosen non-unique unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena[1].playId]);
    expect(count(g.state.player1.groundArena[1], SHIELD)).toBe(1);
  });

  it("unique units (Finn himself) are NOT offered; non-unique enemy units are", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("declining gives nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(count(g.state.player1.groundArena[1], SHIELD)).toBe(0);
  });

  it("control: with only unique units in play there is no prompt", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, FINN).Build());
    await attackBase(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("Ambush is registered", () => {
    expect(HasAmbush(FINN, undefined, undefined, 1)).toBe(true);
  });
});
