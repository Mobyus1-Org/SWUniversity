import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// JTL_228 Barrel Roll (Event, cost 1, Cunning)
//   "Attack with a space unit. After completing this attack, you may exhaust a space unit."

const ROLL = Cards.events.jtl.barrelRoll;
const XWING = Cards.units.sor.allianceXWing;
const MARINE = Cards.units.sor.battlefieldMarine;

describe("JTL_228 Barrel Roll", () => {
  it("attacks with the chosen ready space unit, then may exhaust any space unit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, ROLL).WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(2, XWING).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.spaceArena[0].playId]); // a ready SPACE unit, not the Marine
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(2); // the attack happened
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect([...(prompt(g)?.fromPlayIds ?? [])].sort()).toEqual([g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId].sort());
    await pick(g, 1, g.state.player2.spaceArena[0].playId);

    expect(g.state.player2.spaceArena[0].ready).toBe(false);
  });

  it("the exhaust is optional: declining leaves it ready", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, ROLL).WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(2, XWING).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player2.spaceArena[0].ready).toBe(true);
  });

  it("with no ready space unit that can attack there is nothing to do", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, ROLL).WithSpaceUnitForPlayer(1, XWING, false).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player2.base.damage).toBe(0);
  });
});
