import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7, Vehicle
const SHIELD = Cards.upgrades.token.shield;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const C = Cards.units.lof.tauntaun;

describe("LOF_064 Tauntaun", () => {
  const setup = () => F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, CSF, true, 1)
    .WithGroundUnitForPlayer(2, BIG, true, 1));

  it("When Defeated: may give a Shield token to a damaged non-Vehicle unit", async () => {
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await F.yes(g, 1);
    expect(offered(g)).toEqual([units(g)[0].playId]);
    await F.pick(g, 1, units(g)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toEqual([SHIELD]);
  });

  it("may be declined", async () => {
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    await F.decline(g);
    expect(F.upgradeIds(units(g)[0])).toEqual([]);
  });
});
