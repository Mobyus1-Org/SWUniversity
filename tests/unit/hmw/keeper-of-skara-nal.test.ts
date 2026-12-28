import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.hmw.keeperOfSkaraNal;

describe("HMW_041 Keeper of Skara Nal", () => {
  it("may discard 2 Keepers for +15/+0 and Overwhelm", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.yes(g, 1);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player2.base.damage).toBe(13);
  });

  it("is not offered with only 1 Keeper in hand", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, C));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(5);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.decline(g);
    expect(g.state.player1.hand).toHaveLength(2);
  });
});
