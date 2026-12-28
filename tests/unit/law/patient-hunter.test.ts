import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.patientHunter;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("LAW_073 Patient Hunter", () => {
  it("may give XP at regroup; that unit doesn't ready", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF, false));
    await regroup(g);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    expect(g.state.player2.groundArena[0]).toMatchObject({ ready: false });
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(1);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF, false));
    await regroup(g);
    await F.decline(g);
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(0);
  });
});
