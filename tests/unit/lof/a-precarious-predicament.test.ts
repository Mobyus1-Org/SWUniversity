import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.lof.aPrecariousPredicament;

describe("LOF_222 A Precarious Predicament", () => {
  it("returns the unit unless its controller says the words", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.decline(g, 2);
    expect(F.ids(g.state.player2.hand)).toEqual([CSF]);
  });

  it("stays when they do", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.yes(g, 2);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("then lets you play It's Worse for free", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.events.lof.itsWorse).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.yes(g, 2);
    const spent = g.state.player1.resources.filter(r => !r.ready).length;
    await g.chooseOptionAsync(1, "hand");
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.resources.filter(r => !r.ready)).toHaveLength(spent);
  });
});
