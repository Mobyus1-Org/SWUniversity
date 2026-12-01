import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, pick, prompt, MARINE, CSF, XWING } = F;

// LAW_184 Aerie — Cloud-Rider Dropship: 3/7 Space, cost 6. "On Attack: Deal 2 damage to an enemy ground unit
// and 2 damage to a base."
const AERIE = Cards.units.law.aerieCloudRider;

describe("LAW_184 Aerie (Cloud-Rider Dropship)", () => {
  it("2 damage to an enemy ground unit AND 2 damage to a base", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, AERIE).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0, "space");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.chooseBaseAsync(1, 1); // the second half: a base — here my own
    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player1.base.damage).toBe(12);
  });

  it("the base half may be the enemy's too", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, AERIE).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0, "space");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(10 + 2 + 3); // +3 from the attack itself
  });

  it("only ENEMY GROUND units are offered for the first half", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, AERIE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, XWING).Build());
    await attackBase(g, 0, "space");
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("with no enemy ground unit the base half still happens", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, AERIE).Build());
    await attackBase(g, 0, "space");
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(10 + 2 + 3);
  });
});
