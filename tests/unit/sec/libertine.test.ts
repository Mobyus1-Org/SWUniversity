import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.libertine;
const FOE = Cards.units.ash.onyxCinder;

describe("SEC_212 Libertine", () => {
  it("has an enemy unit capture a friendly one, then gets +1/+0 per captive", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithSpaceUnitForPlayer(2, FOE).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    const foe = g.state.player2.spaceArena[0];
    await F.pick(g, 1, foe.playId);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(F.ids(g.state.player2.spaceArena[0].captives)).toEqual([MARINE]);
  });

  it("gets +1/+0 for each card it guards", () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C));
    const unit = g.state.player1.spaceArena[0];
    unit.captives.push({ ...unit, cardId: MARINE, playId: "900", captives: [], upgrades: [] });
    expect(F.power(unit)).toBe(4);
  });
});
