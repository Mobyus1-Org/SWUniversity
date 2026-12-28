import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ts26.chaoticDiversion;

describe("TS26_31 Chaotic Diversion", () => {
  it("readies an enemy that then can't attack, and shields a friendly unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF, false));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    await g.dispatchAsync(2, "initiate-attack", { playId: g.state.player2.groundArena[0].playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
  });
});
