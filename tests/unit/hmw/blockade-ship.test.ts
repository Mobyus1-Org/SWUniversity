import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { Unit } from "@/server/engine/unit";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const SHIP = Cards.units.hmw.blockadeShip;

// HMW_251 Blockade Ship — Villainy, cost 8, 5/8 Space. "Sentinel / Enemy ground units get –1/–0
// while attacking."
const atk = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).CurrentPower(true);

describe("HMW_251 Blockade Ship", () => {
  it("has Sentinel", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SHIP).Build());
    expect(HasSentinel(SHIP, g.state.player1.spaceArena[0].playId, 1)).toBe(true);
  });

  it("an enemy GROUND unit attacking gets –1/–0 (Marine 3 → 2)", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SHIP).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(atk(g.state.player2.groundArena[0])).toBe(2);
  });

  it("only while attacking: its plain power is unchanged", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SHIP).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(F.power(g.state.player2.groundArena[0])).toBe(3);
  });

  it("enemy SPACE units are not affected", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SHIP).WithSpaceUnitForPlayer(2, F.XWING).Build());
    expect(atk(g.state.player2.spaceArena[0])).toBe(2);
  });

  it("friendly ground units are not affected", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SHIP).WithGroundUnitForPlayer(1, MARINE).Build());
    expect(atk(g.state.player1.groundArena[0])).toBe(3);
  });

  it("control: without a Blockade Ship the enemy Marine attacks for 3", () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).Build());
    expect(atk(g.state.player2.groundArena[0])).toBe(3);
  });

  it("real combat: P2's Marine hits P1's base for 2 under the Ship", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SHIP).WithGroundUnitForPlayer(2, MARINE).WithActivePlayer(2).Build());
    // The Sentinel Ship is in the SPACE arena, so a ground attacker may still hit the base.
    await g.attackWithGroundUnitAsync(2, 0);
    await g.chooseBaseAsync(2, 1);
    expect(g.state.player1.base.damage).toBe(10 + 2);
  });
});
