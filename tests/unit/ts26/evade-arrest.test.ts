import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.evadeArrest;

describe("TS26_82 Evade Arrest", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
    .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, Cards.units.ibh.admiralOzzel));

  it("exhausts any number of non-unique units", async () => {
    const g = setup();
    await play(g);
    expect(offered(g)).toHaveLength(2);
    await F.pick(g, 1, ...offered(g));
    expect([units(g)[0].ready, units(g, 2)[0].ready, units(g, 2)[1].ready]).toEqual([false, false, true]);
  });

  it("may choose nothing", async () => {
    const g = setup();
    await play(g);
    await F.chooseNothing(g);
    expect(units(g)[0].ready).toBe(true);
  });
});
