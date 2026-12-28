import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.law.hunterForHire;

describe("LAW_156 Hunter For Hire", () => {
  it("any player may defeat a Credit to take control of it", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(2, C));
    g.state.player1.supplemental.creditTokens = 1;
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player2.groundArena[0].playId });
    expect(F.ids(g.state.player1.groundArena)).toEqual([C]);
    expect(g.state.player1.supplemental.creditTokens).toBe(0);
  });
});
