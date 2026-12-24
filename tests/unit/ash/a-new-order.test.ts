import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ash.aNewOrder;

describe("ASH_264 A New Order", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C)
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
  const token = Cards.upgrades.token.advantage;

  it("gives an Advantage token to each of 2 units", async () => {
    const g = setup();
    await play(g);
    await F.pick(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toEqual([token]);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([token]);
  });

  it("may choose nothing", async () => {
    const g = setup();
    await play(g);
    await F.chooseNothing(g);
    expect(F.upgradeIds(units(g)[0])).toEqual([]);
  });
});
