import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, upgradeIds } from "../priority-fixtures";

describe("LOF_092 Point Rain Reclaimer", () => {
  it("may take an Experience token if you control a Jedi", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.kiAdiMundi).WithCardInHandForPlayer(1, Cards.units.lof.pointRainReclaimer));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    const u = g.state.player1.groundArena[1];
    if (prompt(g)?.fromPlayIds) await pick(g, 1, u.playId);
    expect(upgradeIds(g.state.player1.groundArena[1])).toEqual([Cards.upgrades.token.experience]);
  });
  it("offers nothing without a Jedi", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.lof.pointRainReclaimer));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
