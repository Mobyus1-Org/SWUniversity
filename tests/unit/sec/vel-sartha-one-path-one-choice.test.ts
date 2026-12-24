import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_224 Vel Sartha", () => {
  it("weakens exhausted enemies while they defend", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.velSartha).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG, false));
    await attack(g, 1, g.state.player1.groundArena[1].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[1].damage).toBe(1);
  });
  it("has Raid 2", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.velSartha));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(6);
  });
});
