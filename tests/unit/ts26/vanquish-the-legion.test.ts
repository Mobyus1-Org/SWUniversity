import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const XWING = Cards.units.token.xWing; // 2/2 Space token
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.vanquishTheLegion;

describe("TS26_48 Vanquish the Legion", () => {
  it("gives each enemy ground unit -2/-2, defeating those left without HP", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE, true, 1).WithGroundUnitForPlayer(2, BIG)
      .WithSpaceUnitForPlayer(2, XWING));
    await play(g);
    expect(units(g, 2).map(u => u.cardId)).toEqual([CSF, BIG]);
    expect(units(g, 2).map(F.power)).toEqual([1, 6]);
    expect(F.power(units(g)[0])).toBe(3);
    expect(g.state.player2.spaceArena).toHaveLength(1);
  });
});
