import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_154 Inner Rim Coalition", () => {
  it("may ready a unit costing 5 or less when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.innerRimCoalition, true, 4).WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SEC_154", true, 4).WithGroundUnitForPlayer(1, "SOR_095", false).WithGroundUnitForPlayer(2, "SOR_046"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
