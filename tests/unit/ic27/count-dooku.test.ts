import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ic27.countDooku;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); await g.passResourceAsync(1); await g.passResourceAsync(2); };

describe("IC27_148 Count Dooku", () => {
  it("lets the opponent ready only 1 ground and 1 space unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE, false).WithGroundUnitForPlayer(2, CSF, false));
    await regroup(g);
    expect(g.state.player2.groundArena.filter(u => u.ready)).toHaveLength(1);
  });

  it("When Played: may exhaust a unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("may exhaust nothing", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, Cards.units.sor.battlefieldMarine));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
