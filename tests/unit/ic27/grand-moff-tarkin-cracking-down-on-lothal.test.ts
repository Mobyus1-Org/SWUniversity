import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const TARKIN = Cards.units.ic27.grandMoffTarkinLothal;
const SENTINEL = Cards.units.ic27.redLeader; // 3/4... Sentinel + Restore 2 (space)
const HOLD = Cards.units.sor.consularSecurityForce; // 3/7, no Sentinel

// IC27_023 Grand Moff Tarkin — Cracking Down on Lothal: 3/6 Ground. "Each friendly unit with
// Sentinel gets +1/+1."
describe("IC27_023 Grand Moff Tarkin", () => {
  it("a friendly Sentinel unit gets +1/+1", () => {
    // The engine reads a process-wide "current game", so read each board's numbers before loading
    // the next one.
    const base = load(board().WithSpaceUnitForPlayer(1, SENTINEL).Build());
    const p0 = F.power(base.state.player1.spaceArena[0]), h0 = F.hp(base.state.player1.spaceArena[0]);
    const withT = load(board().WithGroundUnitForPlayer(1, TARKIN).WithSpaceUnitForPlayer(1, SENTINEL).Build());
    const s1 = withT.state.player1.spaceArena[0];
    expect(F.power(s1)).toBe(p0 + 1);
    expect(F.hp(s1)).toBe(h0 + 1);
  });

  it("a unit without Sentinel gets nothing", () => {
    const g = load(board().WithGroundUnitForPlayer(1, TARKIN).WithGroundUnitForPlayer(1, HOLD).Build());
    expect(F.power(g.state.player1.groundArena[1])).toBe(3);
    expect(F.hp(g.state.player1.groundArena[1])).toBe(7);
  });

  it("enemy Sentinel units are not helped", () => {
    const plain = load(board().WithSpaceUnitForPlayer(2, SENTINEL).Build());
    const plainHp = F.hp(plain.state.player2.spaceArena[0]);
    const g = load(board().WithGroundUnitForPlayer(1, TARKIN).WithSpaceUnitForPlayer(2, SENTINEL).Build());
    expect(F.hp(g.state.player2.spaceArena[0])).toBe(plainHp);
  });

  it("Tarkin himself has no Sentinel, so he is not buffed (3/6)", () => {
    const g = load(board().WithGroundUnitForPlayer(1, TARKIN).Build());
    expect(F.power(g.state.player1.groundArena[0])).toBe(3);
    expect(F.hp(g.state.player1.groundArena[0])).toBe(6);
  });

  it("a Sentinel granted for the phase counts as well", () => {
    const g = load(board().WithGroundUnitForPlayer(1, TARKIN).WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.currentEffects.push({ cardId: "IC27_046", duration: "Phase", affectedPlayer: 1, targetPlayId: g.state.player1.groundArena[1].playId });
    expect(F.power(g.state.player1.groundArena[1])).toBe(4);
  });
});
