import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, ids } from "../priority-fixtures";

// JTL_233 Sweep the Area (Event, cost 3, Cunning)
//   "Return up to 2 non-leader units in the same arena with a combined cost 3 or less to their
//    owners' hands."

const SWEEP = Cards.events.jtl.sweepTheArea;
const MARINE = Cards.units.sor.battlefieldMarine;     // cost 2
const HUNTER = Cards.units.law.profiteeringHunter;    // cost 1
const CSF = Cards.units.sor.consularSecurityForce;    // cost 4 — over budget alone
const XWING = Cards.units.sor.allianceXWing;          // cost 2, space

describe("JTL_233 Sweep the Area", () => {
  it("returns each chosen unit to ITS OWNER's hand (either side), 2 + 1 = 3", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, SWEEP).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, HUNTER).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);

    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(ids(g.state.player2.hand)).toEqual([HUNTER]);
  });

  it("combined cost over 3 is refused (2 + 2)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, SWEEP).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);

    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });

  it("units in different arenas are refused", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, SWEEP).WithGroundUnitForPlayer(1, HUNTER).WithSpaceUnitForPlayer(1, XWING).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player1.spaceArena[0].playId);

    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });

  it("a unit costing more than 3 is not offered at all", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, SWEEP).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("'up to' — a single unit is fine", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, SWEEP).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(ids(g.state.player2.hand)).toEqual([MARINE]);
  });
});
