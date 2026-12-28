import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.generalGrievous;

describe("SEC_187 General Grievous", () => {
  it("returns to hand when attacked, before damage", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(F.ids(g.state.player2.hand)).toEqual([C]);
    expect(g.state.player1.groundArena[0]).toMatchObject({ damage: 0, ready: false });
  });
});
