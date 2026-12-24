import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, ids, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_177 It's Not Over Yet", () => {
  it("readies a unit that neither attacked nor entered, and creates a Spy", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.events.sec.itsNotOverYet));
    g.state.roundState.unitsAttackedThisPhase.push({ fromPlayer: 1, cardId: BIG, playId: g.state.player1.groundArena[1].playId });
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(ids(g.state.player1.groundArena)).toContain("SEC_T01");
  });
  it("may skip the ready and still gets the Spy", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095", false).WithCardInHandForPlayer(1, "SEC_177"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(ids(g.state.player1.groundArena)).toContain("SEC_T01");
  });
});
