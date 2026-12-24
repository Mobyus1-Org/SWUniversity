import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const XWING = Cards.units.token.xWing; // 2/2 Space token
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const offered = (g: ReturnType<typeof F.load>) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const A = Cards.events.ibh.goForTheLegs;
const B = Cards.events.ibh.goForTheLegs045;

describe.each([["IBH_018", A], ["IBH_045", B]])("%s Go for the Legs", (_id, card) => {
  it("exhausts an enemy ground unit, offering no friendly or space unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, card).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, XWING));
    await play(g);
    expect(offered(g)).toEqual([units(g, 2)[0].playId]);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].ready).toBe(false);
  });
});
