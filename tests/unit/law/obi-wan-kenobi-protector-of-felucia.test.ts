import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, power, hp, MARINE, CSF, XWING, XP, up } = F;

// LAW_036 Obi-Wan Kenobi — Protector of Felucia: 7/7 Ground, cost 7.
// "Sentinel. While you control 7 or more units, their printed power is considered to be 7 and
//  printed HP is considered to be 7."
const OBI = Cards.units.law.obiWanKenobiProtectorOfFelucia;

/** Obi-Wan plus `others` Marines for player 1. */
function withObi(others: number) {
  let b = board().WithGroundUnitForPlayer(1, OBI);
  for (let i = 0; i < others; i++) b = b.WithGroundUnitForPlayer(1, MARINE);
  return b;
}
const marines = (g: ReturnType<typeof load>) => g.state.player1.groundArena.filter(u => u.cardId === MARINE);

describe("LAW_036 Obi-Wan Kenobi (Protector of Felucia)", () => {
  it("with 7 units, every friendly unit's printed power and HP are 7", async () => {
    const g = load(withObi(6).Build());
    for (const m of marines(g)) {
      expect(power(m)).toBe(7);
      expect(hp(m)).toBe(7);
    }
  });

  it("with only 6 units the printed stats are untouched (3/3 Marines)", async () => {
    const g = load(withObi(5).Build());
    for (const m of marines(g)) {
      expect(power(m)).toBe(3);
      expect(hp(m)).toBe(3);
    }
  });

  it("modifiers still stack on top of the new printed values (an Experience token → 8/8)", async () => {
    const g = load(withObi(6).Build());
    marines(g)[0].upgrades.push(up(XP, 1));
    expect(power(marines(g)[0])).toBe(8);
    expect(hp(marines(g)[0])).toBe(8);
  });

  it("a unit whose printed stats are LOWER than 7 gains, one that's higher loses (Catamaran 8/8 → 7/7)", async () => {
    const g = load(withObi(5).WithGroundUnitForPlayer(1, Cards.units.hmw.coastalCatamarans).Build());
    const cat = g.state.player1.groundArena.find(u => u.cardId === Cards.units.hmw.coastalCatamarans)!;
    expect(power(cat)).toBe(7);
    expect(hp(cat)).toBe(7);
  });

  it("units in BOTH arenas count toward the 7, and space units are covered too", async () => {
    const g = load(withObi(4).WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(1, XWING).Build());
    expect(power(g.state.player1.spaceArena[0])).toBe(7);
    expect(hp(g.state.player1.spaceArena[0])).toBe(7);
  });

  it("the opponent's units are NOT affected", async () => {
    const g = load(withObi(6).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(power(g.state.player2.groundArena[0])).toBe(3);
  });

  it("drops back to printed values the moment you control fewer than 7 units", async () => {
    const g = load(withObi(6).Build());
    expect(power(marines(g)[0])).toBe(7);
    g.state.player1.groundArena.splice(g.state.player1.groundArena.findIndex(u => u.cardId === MARINE), 1);
    expect(power(marines(g)[0])).toBe(3);
  });

  it("control: without Obi-Wan in play, seven units are just seven units", async () => {
    let b = board();
    for (let i = 0; i < 7; i++) b = b.WithGroundUnitForPlayer(1, MARINE);
    const g = load(b.Build());
    expect(power(marines(g)[0])).toBe(3);
  });

  it("Sentinel: he is registered with the keyword", async () => {
    expect(HasSentinel(OBI)).toBe(true);
    expect(HasSentinel(CSF)).toBe(false);
  });
});
