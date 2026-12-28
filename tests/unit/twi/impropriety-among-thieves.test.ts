import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.twi.improprietyAmongThieves;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(2, "pass-action", {}); await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("TWI_204 Impropriety Among Thieves", () => {
  it("swaps a ready unit from each side until regroup", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(F.ids(g.state.player1.groundArena)).toEqual([CSF]);
    await regroup(g);
    expect(F.ids(g.state.player1.groundArena)).toEqual([MARINE]);
    expect(F.ids(g.state.player2.groundArena)).toEqual([CSF]);
  });
});
