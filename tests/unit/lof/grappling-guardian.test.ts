import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_071 Grappling Guardian", () => {
  it("may defeat a space unit with 6 or less remaining HP", async () => {
    const g = load(board().WithSpaceUnitForPlayer(2, Cards.units.sor.allianceXWing).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.units.lof.grapplingGuardian));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.spaceArena[0].playId]);
    await pick(g, 1, g.state.player2.spaceArena[0].playId);
    expect(g.state.player2.spaceArena).toHaveLength(0);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithSpaceUnitForPlayer(2, "SOR_237").WithCardInHandForPlayer(1, "LOF_071"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.spaceArena).toHaveLength(1);
  });
});
