import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
import { Unit } from "@/server/engine/unit";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const CHIEFTAIN = Cards.units.hmw.theChieftain;
const NOMADS = Cards.units.hmw.duneSeaNomads; // 3/5 Tusken, Raid 3, nothing else

// HMW_212 The Chieftain — Cunning/Heroism, cost 3, 2/5 Ground, Tusken, unique.
//   "This unit gains Raid 1 for each other friendly Tusken unit.
//    While a friendly Tusken unit is defending, it gets +1/+0 for each Raid it has."
const def = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).CurrentPower(false, true);
const raid = (g: ReturnType<typeof load>, i: number) => {
  const u = g.state.player1.groundArena[i];
  return RaidAmount(u.cardId, u.playId, 1);
};

describe("HMW_212 The Chieftain — Raid per other Tusken", () => {
  it("alone he has no Raid", () => {
    expect(raid(load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).Build()), 0)).toBe(0);
  });

  it("gains 1 per OTHER friendly Tusken unit", () => {
    const one = load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(1, NOMADS).Build());
    expect(raid(one, 0)).toBe(1);
    const two = load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(1, NOMADS).WithGroundUnitForPlayer(1, NOMADS).Build());
    expect(raid(two, 0)).toBe(2);
  });

  it("non-Tuskens and enemy Tuskens do not count", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, NOMADS).Build());
    expect(raid(g, 0)).toBe(0);
  });

  it("the Raid is real: attacking the base he deals 2 + 2", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(1, NOMADS).WithGroundUnitForPlayer(1, NOMADS).Build());
    await F.attackBase(g, 0);
    expect(g.state.player2.base.damage - 10).toBe(2 + 2);
  });
});

describe("HMW_212 The Chieftain — defending Tuskens", () => {
  const withChieftain = () => load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(1, NOMADS).WithGroundUnitForPlayer(1, MARINE).Build());

  it("a defending Tusken gets +1/+0 per Raid it has (Nomads: Raid 3)", () => {
    const g = withChieftain();
    const nomads = g.state.player1.groundArena[1];
    expect(def(nomads)).toBe(3 + 3);
  });

  it("the Chieftain himself is a Tusken defender: +1 per his Raid", () => {
    const g = withChieftain();
    expect(def(g.state.player1.groundArena[0])).toBe(2 + 1);
  });

  it("only while DEFENDING — attacking power counts Raid but not the bonus twice", () => {
    const g = withChieftain();
    const nomads = g.state.player1.groundArena[1];
    expect(Unit.FromInterface(nomads).CurrentPower()).toBe(3);
    expect(Unit.FromInterface(nomads).CurrentPower(true)).toBe(3 + 3);
  });

  it("a non-Tusken defender gets nothing", () => {
    const g = withChieftain();
    expect(def(g.state.player1.groundArena[2])).toBe(3);
  });

  it("control: without the Chieftain a defending Nomads is just 3", () => {
    const g = load(board().WithGroundUnitForPlayer(1, NOMADS).Build());
    expect(def(g.state.player1.groundArena[0])).toBe(3);
  });

  it("enemy Tuskens are not helped by my Chieftain", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(2, NOMADS).Build());
    expect(def(g.state.player2.groundArena[0])).toBe(3);
  });

  it("in real combat the Tusken defender's counter-damage includes the bonus", async () => {
    // P2's CSF (3/7) attacks the friendly Nomads: 3 power + Raid-3 bonus = 6 counter-damage.
    const g = load(board().WithGroundUnitForPlayer(1, CHIEFTAIN).WithGroundUnitForPlayer(1, NOMADS).WithGroundUnitForPlayer(2, F.CSF).Build());
    await g.dispatchAsync(1, "pass-action", {});
    await g.attackWithGroundUnitAsync(2, 0);
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: [g.state.player1.groundArena[1].playId] });
    expect(g.state.player2.groundArena[0].damage).toBe(6);
  });
});
