import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SHD_227 Look the Other Way", () => {
  it("lets the controller pay 2 to stay ready", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.shd.lookTheOtherWay));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await yes(g, 2);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
    expect(g.state.player2.resources.filter(r => !r.ready)).toHaveLength(2);
  });
  it("exhausts if they don't", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.shd.lookTheOtherWay));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await no(g, 2);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
});
