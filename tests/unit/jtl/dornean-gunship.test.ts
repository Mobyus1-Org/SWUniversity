import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, assignIndirect } from "../priority-fixtures";

// JTL_116 Dornean Gunship (Unit, cost 5, 4/6 Space, Command, Vehicle/Capital Ship)
//   "When Played: Deal indirect damage to a player equal to the number of Vehicle units you control.
//    (That player assigns that much unpreventable damage among their base and units.)"

const GUNSHIP = Cards.units.jtl.dorneanGunship;
const XWING = Cards.units.sor.allianceXWing;       // Vehicle
const MARINE = Cards.units.sor.battlefieldMarine;  // not a Vehicle

describe("JTL_116 Dornean Gunship", () => {
  it("counts the Vehicle units you control, itself included, and the opponent assigns that much", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, GUNSHIP).WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseOptionAsync(1, "Opponent");
    await assignIndirect(g, 2, ["player2.base", 2]); // Gunship + X-Wing; the Marine is no Vehicle

    expect(g.state.player2.base.damage).toBe(2);
  });

  it("assigning the wrong total is rejected", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, GUNSHIP).WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Opponent");
    await assignIndirect(g, 2, ["player2.base", 3]);

    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player2.base.damage).toBe(0);
  });

  it("enemy Vehicles are not counted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, GUNSHIP).WithSpaceUnitForPlayer(2, XWING).WithSpaceUnitForPlayer(2, XWING).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Opponent");
    await assignIndirect(g, 2, ["player2.base", 1]); // just the Gunship

    expect(g.state.player2.base.damage).toBe(1);
  });
});
