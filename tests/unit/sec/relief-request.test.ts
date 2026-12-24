import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_074 Relief Request", () => {
  it("heals 3, then 3 from another unit after disclosing Vigilance", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG, true, 4).WithGroundUnitForPlayer(1, BIG, true, 4).WithCardInHandForPlayer(1, Cards.events.sec.reliefRequest).WithCardInHandForPlayer(1, BIG));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual([1, 1]);
  });
  it("heals just once without the disclose", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG, true, 4).WithCardInHandForPlayer(1, Cards.events.sec.reliefRequest));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(prompt(g)).toBeFalsy();
    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });
  it("may decline the disclose, healing only once", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_046", true, 4).WithGroundUnitForPlayer(1, "SOR_046", true, 4).WithCardInHandForPlayer(1, "SEC_074").WithCardInHandForPlayer(1, "SOR_046"));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await decline(g);
    expect(g.state.player1.groundArena.map(u => u.damage)).toEqual([1, 4]);
  });
});
