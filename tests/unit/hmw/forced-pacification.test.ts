import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.hmw.forcedPacification;

describe("HMW_253 Forced Pacification", () => {
  it("exhausts 2 enemy units per friendly unit defeated", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    const [a, b] = g.state.player2.groundArena;
    await F.pick(g, 1, a.playId, b.playId);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena.map(u => u.ready)).toEqual([false, false, true]);
  });

  it("may defeat nothing", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.chooseNothing(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
