import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ts26.lomPyke;

describe("TS26_51 Lom Pyke", () => {
  it("each opponent may heal 5; if they do, give 2 XP", async () => {
    const g = F.load(F.board().TheirBase(Cards.bases.common.green30HP, 8).WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 2);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(3);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().TheirBase(Cards.bases.common.green30HP, 8).WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g, 2);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
  });
});
