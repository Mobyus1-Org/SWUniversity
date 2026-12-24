import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_055 Dhani Pilgrim", () => {
  it("heals 1 when played", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithCardInHandForPlayer(1, Cards.units.sec.dhaniPilgrim));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage).toBe(4);
  });
  it("heals 1 when defeated", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithGroundUnitForPlayer(1, Cards.units.sec.dhaniPilgrim).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.base.damage).toBe(4);
  });
});
