import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const XWING = Cards.units.token.xWing; // 2/2 Space Vehicle token
const XP = Cards.upgrades.token.experience;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const ships = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const passBoth = async (g: G) => {
  await g.dispatchAsync(1, "pass-action", {});
  await g.dispatchAsync(2, "pass-action", {});
};
const C = Cards.units.lof.dume;

describe("LOF_055 Dume", () => {
  it("when the regroup phase starts, gives an Experience token to each other friendly non-Vehicle unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, CSF));
    await passBoth(g);
    expect(F.upgradeIds(units(g)[1])).toEqual([XP]);
    expect([units(g)[0], ships(g)[0], units(g, 2)[0]].map(F.upgradeIds)).toEqual([[], [], []]);
  });
});
