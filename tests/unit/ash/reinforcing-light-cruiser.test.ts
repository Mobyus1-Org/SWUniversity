import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ash.reinforcingLightCruiser;

describe("ASH_051 Reinforcing Light Cruiser", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));

  it("When Played: may exhaust a unit", async () => {
    const g = setup();
    await play(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].ready).toBe(false);
  });

  it("may be declined", async () => {
    const g = setup();
    await play(g);
    await F.decline(g);
    expect(units(g, 2)[0].ready).toBe(true);
  });

  it("has Restore 1", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.common.blue30HP, 10).WithSpaceUnitForPlayer(1, C));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(9);
  });
});
