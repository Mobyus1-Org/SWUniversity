import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.sec.emissariesFromRyloth;

describe("SEC_206 Emissaries from Ryloth", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, RACER));

  it("When Played: may give a unit -3/-0 for this phase", async () => {
    const g = setup();
    await play(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.power(units(g, 2)[0])).toBe(1);
  });

  it("may be declined", async () => {
    const g = setup();
    await play(g);
    await F.decline(g);
    expect(F.power(units(g, 2)[0])).toBe(4);
  });
});
