import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.jabbasRancor;

describe("LAW_216 Jabba's Rancor", () => {
  it("On Attack: the opponent picks a ground unit you may deal 7 to", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.pick(g, 2, g.state.player2.groundArena[0].playId);
    await F.yes(g, 1);
    expect(F.ids(g.state.player2.groundArena)).toEqual([MARINE]);
    expect(g.state.player2.base.damage).toBe(7);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.pick(g, 2, g.state.player2.groundArena[0].playId);
    await F.decline(g);
    expect(g.state.player2.groundArena).toHaveLength(2);
  });
});
