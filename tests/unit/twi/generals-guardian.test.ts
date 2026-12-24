import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("TWI_083 General's Guardian", () => {
  it("creates a Battle Droid when attacked", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, Cards.units.twi.generalsGuardian));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.groundArena)).toContain("TWI_T01");
  });
});
