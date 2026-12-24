import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const SHIELD = Cards.upgrades.token.shield;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ash.trexlerArmoredMarauder;

describe("ASH_082 Trexler Armored Marauder", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C)
    .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF));

  it("may give a Shield token to a unit that costs 3 or less", async () => {
    const g = setup();
    await play(g);
    await F.yes(g, 1);
    expect(offered(g)).toEqual([units(g, 2)[0].playId]);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([SHIELD]);
  });

  it("may be declined", async () => {
    const g = setup();
    await play(g);
    await F.decline(g);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([]);
  });
});
