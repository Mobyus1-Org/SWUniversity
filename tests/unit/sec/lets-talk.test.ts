import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.sec.letsTalk;

describe("SEC_131 Let's Talk", () => {
  it("has each friendly unit capture an enemy in its arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF)
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena.map(u => u.captives.length)).toEqual([1, 1]);
  });
});
