import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.doctorAphra;

describe("LAW_194 Doctor Aphra", () => {
  it("discards 3 and may return an Underworld card", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.shd.ephantMon).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(1, g.state.player1.discard[0].playId);
    expect(F.ids(g.state.player1.hand)).toEqual([Cards.units.shd.ephantMon]);
    expect(g.state.player1.discard).toHaveLength(2);
    expect(g.state.player2.base.damage).toBe(4);
  });

  it("may return nothing", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.units.shd.ephantMon));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(1, "none");
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.discard).toHaveLength(1);
  });
});
