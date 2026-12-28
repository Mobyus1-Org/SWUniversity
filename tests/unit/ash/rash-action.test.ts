import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ash.rashAction;

describe("ASH_162 Rash Action", () => {
  it("attacks with +1/+0 and makes the opponent discard after base damage", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    await g.chooseCardFromHandAsync(2, 0);
    expect(g.state.player2.base.damage).toBe(4);
    expect(g.state.player2.hand).toHaveLength(0);
  });
});
