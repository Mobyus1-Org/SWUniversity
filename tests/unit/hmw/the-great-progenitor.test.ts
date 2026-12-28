import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.hmw.theGreatProgenitor;

describe("HMW_067 The Great Progenitor", () => {
  it("may weaken itself for a Beast per Weakness token", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.yes(g, 1);
    expect(g.state.player1.groundArena).toHaveLength(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
