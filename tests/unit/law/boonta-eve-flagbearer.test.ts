import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.law.boontaEveFlagbearer;

describe("LAW_112 Boonta Eve Flagbearer", () => {
  it("heals 2 on the first friendly attack of the phase only", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.common.blue30HP, 10).WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    expect(g.state.player1.base.damage).toBe(8);
    await g.dispatchAsync(2, "pass-action", {});
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(8);
  });
});
