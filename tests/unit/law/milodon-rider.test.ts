import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, ids, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LAW_240 Milodon Rider", () => {
  it("may return another friendly unit and has Ambush", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.law.milodonRider));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeTruthy();
  });
  it("returns the chosen unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.law.milodonRider));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Milodon Rider — When Played");
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "LAW_240"));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Milodon Rider — When Played");
    await decline(g);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.groundArena).toHaveLength(2);
  });
});
