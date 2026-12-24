import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_142 Fulminatrix", () => {
  it("may deal 4 to a ground unit when played", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.fulminatrix));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(4);
  });
  it("may do it on attack too", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.fulminatrix).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(4);
    expect(g.state.player2.base.damage).toBe(9);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "SEC_142"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual(g.state.player2.groundArena.map(() => 0));
  });
});
