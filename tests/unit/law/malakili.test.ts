import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.law.malakili;
import { TraitContains } from "@/server/engine/core-functions";

describe("LAW_212 Malakili", () => {
  it("gives friendly Creatures the Underworld trait, in play or not", () => {
    F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(TraitContains(Cards.units.hmw.arenaNexu, "Underworld", 1)).toBe(true);
    expect(TraitContains(Cards.units.hmw.arenaNexu, "Underworld", 2)).toBe(false);
    expect(TraitContains(MARINE, "Underworld", 1)).toBe(false);
  });
});
