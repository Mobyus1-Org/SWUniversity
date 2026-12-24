import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_205 Flash the Vents", () => {
  it("attacks with +2/+0, then defeats the unit if it damaged a base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.law.flashTheVents));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(5);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
  it("also defeats a unit whose own ability damaged a base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_142").WithGroundUnitForPlayer(2, "SEC_081")
      .WithCardInHandForPlayer(1, Cards.events.law.flashTheVents));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, "player2.base");
    expect(g.state.player2.base.damage).toBe(1);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
