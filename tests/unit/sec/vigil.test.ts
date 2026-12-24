import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes } from "../priority-fixtures";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("SEC_050 Vigil", () => {
  const VIGIL = Cards.units.sec.vigil;
  it("prevents 1 damage to other friendly units, in combat and from abilities", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, VIGIL).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });
  it("takes 1 extra damage from another card", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.jediStarfighter).WithSpaceUnitForPlayer(2, VIGIL));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.spaceArena[0].playId);
    expect(g.state.player2.spaceArena[0].damage).toBe(4); // ability 1+1, combat 1+1
  });
  it("has Plot", () => {
    expect(HasPlot(VIGIL)).toBe(true);
  });
});
