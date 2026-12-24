import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7, Vehicle
const XP = Cards.upgrades.token.experience;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const C = Cards.units.ts26.wartimeMercenaries;

describe("TS26_54 Wartime Mercenaries", () => {
  const setup = () => F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, BIG));

  it("When Defeated: the opponent may give an Experience token to a unit", async () => {
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await F.yes(g, 2);
    await F.pick(g, 2, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([XP]);
  });

  it("the opponent may decline", async () => {
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await F.decline(g, 2);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([]);
  });
});
