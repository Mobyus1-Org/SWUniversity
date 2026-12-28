import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ash.grogu;

describe("ASH_155 Grogu", () => {
  it("may attack with a unit when you take the initiative", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "claim-initiative", {});
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "claim-initiative", {});
    await F.decline(g);
    expect(g.state.player2.base.damage).toBe(0);
  });
});
