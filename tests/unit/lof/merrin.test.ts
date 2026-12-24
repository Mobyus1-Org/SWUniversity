import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, no } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_160 Merrin", () => {
  const build = () => load(board().WithGroundUnitForPlayer(1, Cards.units.lof.merrin).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, MARINE));
  it("may discard a card to deal 2 damage to a unit", async () => {
    const g = build();
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(2);
  });
  it("may decline", async () => {
    const g = build();
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await no(g, 1);
    expect(g.state.player1.hand).toHaveLength(1);
    expect(g.state.player2.base.damage).toBe(2);
  });
});
