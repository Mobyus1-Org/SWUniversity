import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, upgradeIds, decline } from "../priority-fixtures";

const XP = Cards.upgrades.token.experience;

describe("SEC_027 The Chancellor's Shuttle", () => {
  it("may give Experience when defeated if you control Chancellor Palpatine", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.theChancellorsShuttle, true, 2).WithGroundUnitForPlayer(1, "SEC_082").WithSpaceUnitForPlayer(2, Cards.units.sor.allianceXWing));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
  it("offers nothing without him, and has Restore 1", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithSpaceUnitForPlayer(1, Cards.units.sec.theChancellorsShuttle));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(4);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, "SEC_027", true, 2).WithGroundUnitForPlayer(1, "SEC_082").WithSpaceUnitForPlayer(2, "SOR_237"));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
  });
});
