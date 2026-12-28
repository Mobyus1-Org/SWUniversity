import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.lof.theTragedyOfPlagueis;

describe("LOF_043 The Tragedy of Plagueis", () => {
  it("keeps the chosen unit alive at 0 HP, and the opponent loses a unit of their choice", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    await F.pick(g, 2, g.state.player2.groundArena[1].playId);
    expect(F.ids(g.state.player2.groundArena)).toEqual([CSF]);
    await g.dispatchAsync(2, "pass-action", {});
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
