import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.shd.ephantMon;

describe("SHD_088 Ephant Mon", () => {
  it("has a friendly unit capture an enemy that attacked your base this phase", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(1, C));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(F.ids(g.state.player1.groundArena[0].captives)).toEqual([MARINE]);
  });
});
