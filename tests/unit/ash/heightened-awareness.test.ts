import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const ADV = Cards.upgrades.token.advantage;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const passBoth = async (g: G) => {
  await g.dispatchAsync(1, "pass-action", {});
  await g.dispatchAsync(2, "pass-action", {});
};
const C = Cards.upgrades.ash.heightenedAwareness;

describe("ASH_227 Heightened Awareness", () => {
  it("the attached unit gets an Advantage token when the regroup phase starts", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    await g.dispatchAsync(2, "pass-action", {});
    await passBoth(g);
    expect(F.upgradeIds(units(g)[0]).sort()).toEqual([C, ADV].sort());
  });
});
