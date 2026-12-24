import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_144 Tempest Assault", () => {
  it("deals 2 to each enemy space unit after you damaged their base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, Cards.units.sec.fulminatrix).WithSpaceUnitForPlayer(1, Cards.units.sec.fulminatrix).WithCardInHandForPlayer(1, Cards.events.sec.tempestAssault));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player2.spaceArena[0].damage).toBe(2);
    expect(g.state.player1.spaceArena[0].damage).toBe(0);
  });
  it("does nothing otherwise", async () => {
    const g = load(board().WithSpaceUnitForPlayer(2, Cards.units.sec.fulminatrix).WithCardInHandForPlayer(1, Cards.events.sec.tempestAssault));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player2.spaceArena[0].damage).toBe(0);
  });
  it("defeats a unit the damage kills", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sor.battlefieldMarine).WithSpaceUnitForPlayer(2, "SOR_225")
      .WithCardInHandForPlayer(1, Cards.events.sec.tempestAssault));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player2.spaceArena).toHaveLength(0);
  });
});
