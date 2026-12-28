import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";
import { CardHp, CardPower } from "@/server/engine/card-db/generated";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.galliusRax;
const TWO = Cards.units.ts26.boKatanKryze; // Bo-Katan Kryze — two printed keywords

describe("ASH_100 Gallius Rax", () => {
  it("buffs another friendly unit with 2 different keywords by +2/+2", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, TWO).WithGroundUnitForPlayer(1, C));
    const unit = g.state.player1.groundArena[0];
    expect(F.power(unit)).toBe(CardPower(TWO) + 2);
    expect(Unit.FromInterface(unit).TotalHP()).toBe(CardHp(TWO) + 2);
  });

  it("does not buff a unit with one keyword or none", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, C));
    expect(F.power(g.state.player1.groundArena[0])).toBe(3);
  });
});
