import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.shd.letTheWookieeWin;

describe("SHD_205 Let the Wookiee Win", () => {
  it("opponent may let you ready resources", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(2, "resources");
    expect(g.state.player1.resources.every(r => r.ready)).toBe(true);
  });

  it("or let you ready a unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE, false));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(2, "unit");
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
