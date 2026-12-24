import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, upgradeIds } from "../priority-fixtures";

const SHIELD = Cards.upgrades.token.shield;

describe("LOF_076 Soresu Stance", () => {
  it("plays a Force unit from hand, paying for it, with a Shield", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.lof.soresuStance).WithCardInHandForPlayer(1, Cards.units.lof.ezraBridger));
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await g.chooseCardFromHandAsync(1, 0);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([SHIELD]);
    expect(g.state.player1.resources.filter(r => r.ready).length).toBeLessThan(before);
  });
});
