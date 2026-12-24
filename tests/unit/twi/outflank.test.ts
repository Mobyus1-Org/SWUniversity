import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.twi.outflank;

describe("TWI_123 Outflank", () => {
  it("attacks with 2 units, one at a time", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C)
      .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    await g.chooseBaseAsync(1, 2);
    await F.pick(g, 1, units(g)[1].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(6);
  });
});
