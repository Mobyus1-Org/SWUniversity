import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.lof.alwaysTwo;

describe("LOF_042 Always Two", () => {
  it("gives 2 Shields and 2 XP to 2 unique Sith and defeats the other friendlies", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.sor.darthVaderLeaderUnit).WithGroundUnitForPlayer(1, Cards.units.lof.darthVader).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    const [a, b] = g.state.player1.groundArena;
    await F.pick(g, 1, a.playId, b.playId);
    expect(g.state.player1.groundArena).toHaveLength(2);
    expect(g.state.player1.groundArena.map(u => u.upgrades.length)).toEqual([4, 4]);
  });
});
