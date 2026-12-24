import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper

describe("SEC_032 Kylo Ren's Command Shuttle", () => {
  it("gives friendly ground units with Sentinel +0/+2 only", () => {
    const guard = Cards.units.sor.cellBlockGuard; // 3/3 Sentinel
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.kyloRensCommandShuttle)
      .WithGroundUnitForPlayer(1, guard).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, guard));
    const hp = (p: 1 | 2, i: number) => Unit.FromInterface((p === 1 ? g.state.player1 : g.state.player2).groundArena[i]).TotalHP();
    expect(hp(1, 0)).toBe(5);
    expect(power(g.state.player1.groundArena[0])).toBe(3);
    expect(hp(1, 1)).toBe(3);
    expect(hp(2, 0)).toBe(3);
  });
});
