import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.sec.theEyeOfAldhani;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(2, "pass-action", {}); await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("SEC_073 The Eye of Aldhani", () => {
  it("makes the opponent pay 1 per unit or exhaust it next action phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await regroup(g);
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    await F.yes(g, 2);
    await F.decline(g, 2);
    expect(g.state.player2.groundArena.filter(u => u.ready)).toHaveLength(1);
  });
});
