import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.events.shd.tripleDarkRaid;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(2, "pass-action", {}); await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("SHD_194 Triple Dark Raid", () => {
  it("plays a Vehicle 5 cheaper and ready, then returns it at end of phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.sor.tieLnFighter));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.sor.tieLnFighter));
    expect(g.state.player1.spaceArena[0].ready).toBe(true);
    await regroup(g);
    expect(g.state.player1.spaceArena).toHaveLength(0);
    expect(F.ids(g.state.player1.hand)).toContain(Cards.units.sor.tieLnFighter);
  });
});
