import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.jtl.houndsTooth;

describe("JTL_185 Hound's Tooth", () => {
  it("deals damage first to an exhausted unit that did not just enter play", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithSpaceUnitForPlayer(2, Cards.units.sor.tieLnFighter, false));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(g.state.player1.spaceArena[0].damage).toBe(0);
  });

  it("trades simultaneously against a ready unit", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithSpaceUnitForPlayer(2, Cards.units.sor.tieLnFighter));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    expect(g.state.player1.spaceArena[0].damage).toBe(2);
  });
});
