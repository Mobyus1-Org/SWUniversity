import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, setForce, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_252 The Daughter", () => {
  it("may use the Force to heal 2 when your base is damaged", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.theDaughter).WithGroundUnitForPlayer(2, MARINE).WithActivePlayer(2));
    setForce(g, 1);
    await attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await yes(g, 1);
    expect(g.state.player1.base.damage).toBe(1);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("may keep the Force", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "LOF_252").WithGroundUnitForPlayer(2, "SOR_095").WithActivePlayer(2));
    setForce(g, 1);
    await attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await decline(g);
    expect(g.state.player1.base.damage).toBe(3);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
