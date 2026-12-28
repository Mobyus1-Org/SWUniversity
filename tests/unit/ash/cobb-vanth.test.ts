import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.cobbVanth;

describe("ASH_060 Cobb Vanth", () => {
  it("may take 2 damage to shield another unit you play", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
    expect(g.state.player1.groundArena[1].upgrades).toHaveLength(1);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });
});
