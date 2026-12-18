import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

// LAW_167 Common Cause (Event, cost 2, Command)
//   "Give a unit +1/+1 for this phase for each different aspect among units you control."

const CAUSE = Cards.events.law.commonCause;
const MARINE = Cards.units.sor.battlefieldMarine;  // Command, Heroism
const CSF = Cards.units.sor.consularSecurityForce; // Vigilance, Heroism
const SWOOP = Cards.units.sor.swoopRacer;          // Cunning

describe("LAW_167 Common Cause", () => {
  it("gives +N/+N where N is the number of different aspects among YOUR units — on any unit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, CAUSE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build(),
    );

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    // Command, Heroism, Vigilance = 3 different aspects
    expect(power(g.state.player2.groundArena[0])).toBe(6);
    expect(Unit.FromInterface(g.state.player2.groundArena[0]).CurrentHP()).toBe(6);
  });

  it("repeated aspects count once", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CAUSE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);

    expect(power(g.state.player1.groundArena[0])).toBe(5); // 3 + 2 (Command, Heroism)
  });

  it("with no friendly units the count is 0 and the buff is nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CAUSE).WithGroundUnitForPlayer(2, SWOOP).Build());

    await g.playCardFromHandAsync(1, 0);
    if (prompt(g)?.type === "Target") await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(power(g.state.player2.groundArena[0])).toBe(4); // unchanged
  });
});
