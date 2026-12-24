import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_247 Evil is Everywhere", () => {
  it("defeats a unit costing no more than the friendly Villainy icons", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.politicalBully).WithGroundUnitForPlayer(1, Cards.units.sec.fnTrooperCorps).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.sec.evilIsEverywhere));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toContain(g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.groundArena[1].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
  });
});
