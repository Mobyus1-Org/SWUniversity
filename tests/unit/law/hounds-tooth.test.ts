import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.law.houndsTooth;

describe("LAW_033 Hound's Tooth", () => {
  it("may defeat a unit with less power after its attack", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });
});
