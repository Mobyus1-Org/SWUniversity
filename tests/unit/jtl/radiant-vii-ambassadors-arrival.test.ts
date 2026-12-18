import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, assignIndirect, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

// JTL_226 Radiant VII — Ambassadors' Arrival (Unit, cost 7, 5/6 Space, unique, Cunning)
//   "Each enemy non-leader unit gets –1/–0 for each damage on it. When Played: Deal 5 indirect
//    damage to a player."

const RADIANT = Cards.units.jtl.radiantViiAmbassadorsArrival;
const MARINE = Cards.units.sor.battlefieldMarine;   // 3/3

describe("JTL_226 Radiant VII — Ambassadors' Arrival", () => {
  it("each ENEMY non-leader unit gets –1/–0 per damage on it", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, RADIANT).WithGroundUnitForPlayer(2, MARINE, true, 2).Build());

    expect(power(g.state.player2.groundArena[0])).toBe(1); // 3 – 2
    expect(Unit.FromInterface(g.state.player2.groundArena[0]).TotalHP()).toBe(3); // –X/–0: HP untouched
  });

  it("control: without Radiant VII the damaged unit keeps its power", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(2, MARINE, true, 2).Build());

    expect(power(g.state.player2.groundArena[0])).toBe(3);
  });

  it("control: FRIENDLY units are not shrunk", () => {
    const g = new GameTestAdapter();
    // A different leader: Krennic's own "+1 power while damaged" would muddy the number.
    g.loadNewState(board().MyLeader(Cards.leaders.sor.sabineWren).WithSpaceUnitForPlayer(1, RADIANT).WithGroundUnitForPlayer(1, MARINE, true, 2).Build());

    expect(power(g.state.player1.groundArena[0])).toBe(3);
  });

  it("an undamaged enemy unit is unchanged, and power never goes below 0", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, RADIANT).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE, true, 2).Build());

    expect(power(g.state.player2.groundArena[0])).toBe(3);
    expect(power(g.state.player2.groundArena[1])).toBe(1);
  });

  it("When Played: 5 indirect damage to the chosen player", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, RADIANT).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Opponent");
    await assignIndirect(g, 2, ["player2.base", 5]);

    expect(g.state.player2.base.damage).toBe(5);
  });
});
