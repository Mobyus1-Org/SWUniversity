import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ash.amnestyOfficer;

describe("ASH_214 Amnesty Officer", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C)
    .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, Cards.units.ts26.rupingRider));

  it("may exhaust a unit that has a keyword", async () => {
    const g = setup();
    await play(g);
    await F.yes(g, 1);
    expect(offered(g)).toEqual([units(g, 2)[1].playId]);
    await F.pick(g, 1, units(g, 2)[1].playId);
    expect(units(g, 2)[1].ready).toBe(false);
  });

  it("may be declined", async () => {
    const g = setup();
    await play(g);
    await F.decline(g);
    expect(units(g, 2)[1].ready).toBe(true);
  });
});
