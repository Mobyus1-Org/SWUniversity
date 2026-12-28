import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
import { playCost } from "@/server/engine/card-playability";
const C = Cards.units.ash.pitDroidTeam;
const UP = Cards.upgrades.sor.academyTraining;

describe("ASH_075 Pit Droid Team", () => {
  it("discounts the first upgrade on another friendly unit each phase", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, UP).WithCardInHandForPlayer(1, UP));
    const host = g.state.player1.groundArena[1].playId;
    const spent = () => g.state.player1.resources.filter(r => !r.ready).length;
    const full = playCost(g.state, 1, UP);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    expect(spent()).toBe(full - 1);
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    expect(spent()).toBe(2 * full - 1);
  });

  it("does not discount an upgrade on itself", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, UP));
    const full = playCost(g.state, 1, UP);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.resources.filter(r => !r.ready)).toHaveLength(full);
  });
});
