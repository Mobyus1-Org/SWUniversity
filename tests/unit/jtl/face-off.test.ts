import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.jtl.faceOff;

describe("JTL_178 Face Off", () => {
  it("readies an enemy unit and then a friendly one in that arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(2, CSF, false));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("does nothing once initiative is taken", async () => {
    const g = F.load(F.board().WithInitiativeClaimed().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF, false));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(2, CSF, false));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
});
