import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const ADV = Cards.upgrades.token.advantage;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const passBoth = async (g: G) => {
  await g.dispatchAsync(1, "pass-action", {});
  await g.dispatchAsync(2, "pass-action", {});
};
const C = Cards.units.ash.alphabetSquadronUWing;

describe("ASH_159 Alphabet Squadron U-Wing", () => {
  it("when the regroup phase starts, gives an Advantage token to a unit", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await passBoth(g);
    await F.pick(g, 1, units(g)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toEqual([ADV]);
    expect(HasOverwhelm(C)).toBe(true);
  });
});
