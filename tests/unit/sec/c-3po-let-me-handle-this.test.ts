import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("SEC_093 C-3PO", () => {
  it("returns itself to hand to give a unit +2/+2", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.c3po).WithGroundUnitForPlayer(1, MARINE));
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.sec.c3po, playId: g.state.player1.groundArena[0].playId });
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect([power(g.state.player1.groundArena[0]), hp(g.state.player1.groundArena[0])]).toEqual([5, 5]);
    expect(ids(g.state.player1.hand)).toEqual([Cards.units.sec.c3po]);
  });
});
