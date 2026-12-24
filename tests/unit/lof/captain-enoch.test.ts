import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 Trooper

describe("LOF_083 Captain Enoch", () => {
  it("gets +1/+0 per Trooper unit in your discard pile", () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.captainEnoch)
      .WithCardInDiscardForPlayer(1, MARINE).WithCardInDiscardForPlayer(1, BIG)
      .WithCardInDiscardForPlayer(1, Cards.units.sor.wampa).WithCardInDiscardForPlayer(2, MARINE));
    const u = Unit.FromInterface(g.state.player1.groundArena[0]);
    expect(u.CurrentPower()).toBe(3);
    expect(u.TotalHP()).toBe(5);
  });
  it("is 1 power with an empty discard pile", () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.captainEnoch));
    expect(power(g.state.player1.groundArena[0])).toBe(1);
  });
});
