import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.shd.alteringTheDeal;

describe("SHD_243 Altering the Deal", () => {
  it("discards a captured card guarded by a friendly unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF));
    const guard = g.state.player1.groundArena[0];
    guard.captives.push({ ...guard, cardId: MARINE, playId: "900", owner: 2, controller: 2, captives: [], upgrades: [] });
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, "900");
    expect(g.state.player1.groundArena[0].captives).toHaveLength(0);
    expect(F.ids(g.state.player2.discard)).toEqual([MARINE]);
  });
});
