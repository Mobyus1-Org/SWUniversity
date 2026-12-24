import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_067 Umbaran Mobile Cannon", () => {
  it("prevents the first damage each phase", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.umbaranMobileCannon).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE).WithActivePlayer(2));
    await attack(g, 2, g.state.player2.groundArena[0].playId, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
    await g.dispatchAsync(1, "pass-action", {});
    await attack(g, 2, g.state.player2.groundArena[0].playId, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
