import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.lof.liberatedByDarkness;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(2, "pass-action", {}); await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("LOF_189 Liberated by Darkness", () => {
  it("uses the Force to take a non-leader unit until regroup", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    F.setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(F.ids(g.state.player1.groundArena)).toEqual([CSF]);
    expect(g.state.player1.supplemental.forceToken).toBe(false);
    await regroup(g);
    expect(F.ids(g.state.player2.groundArena)).toEqual([CSF]);
  });

  it("does nothing without the Force", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
  });
});
