import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const offered = (g: ReturnType<typeof F.load>) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ash.keepThemTalking;

describe("ASH_233 Keep Them Talking", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
    .WithGroundUnitForPlayer(2, RACER).WithGroundUnitForPlayer(2, CSF));

  it("exhausts up to 2 units that each cost 3 or less", async () => {
    const g = setup();
    await play(g);
    expect(offered(g)).toHaveLength(2);
    await F.pick(g, 1, units(g)[0].playId, units(g, 2)[0].playId);
    expect(units(g)[0].ready).toBe(false);
    expect(units(g, 2)[0].ready).toBe(false);
    expect(units(g, 2)[1].ready).toBe(true);
  });

  it("may choose nothing", async () => {
    const g = setup();
    await play(g);
    await F.chooseNothing(g);
    expect(units(g)[0].ready).toBe(true);
  });
});
