import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.c3PO;

describe("LAW_152 C-3PO", () => {
  it("may give XP to a non-leader unit sharing a Trait with your leader", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithGroundUnitForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.yes(g, 1);
    expect(F.prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
    await F.pick(g, 1, g.state.player1.groundArena[1].playId);
    expect(g.state.player1.groundArena[1].upgrades).toHaveLength(1);
    expect(g.state.player2.base.damage).toBe(1);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithGroundUnitForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player1.groundArena[1].upgrades).toHaveLength(0);
    expect(g.state.player2.base.damage).toBe(1);
  });
});
