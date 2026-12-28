import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ash.garSaxon;

describe("ASH_047 Gar Saxon", () => {
  it("may create a Mandalorian when you play an upgrade on it, once each round", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.upgrades.sor.academyTraining).WithCardInHandForPlayer(1, Cards.upgrades.sor.academyTraining));
    const host = g.state.player1.groundArena[0].playId;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    await F.yes(g, 1);
    expect(g.state.player1.groundArena).toHaveLength(2);
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    expect(F.prompt(g)).toBeUndefined();
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.upgrades.sor.academyTraining).WithCardInHandForPlayer(1, Cards.upgrades.sor.academyTraining));
    const host = g.state.player1.groundArena[0].playId;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    await F.decline(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
