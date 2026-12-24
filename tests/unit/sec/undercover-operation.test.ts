import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_236 Undercover Operation", () => {
  it("readies a unit played this phase and creates a Spy if it is cheap", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG, false).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.sec.undercoverOperation));
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena[1].ready).toBe(true);
    expect(ids(g.state.player1.groundArena)).toContain("SEC_T01");
  });
  it("creates no Spy for an expensive one", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.events.sec.undercoverOperation));
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
