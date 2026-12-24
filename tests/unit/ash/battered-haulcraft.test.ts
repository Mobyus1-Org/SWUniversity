import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const XWING = Cards.units.token.xWing; // 2/2 Space Vehicle token
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const ships = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ash.batteredHaulcraft;

describe("ASH_071 Battered Haulcraft", () => {
  it("deals 1 damage to itself and 1 to an enemy space unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithSpaceUnitForPlayer(2, XWING));
    await play(g);
    await F.pick(g, 1, ships(g, 2)[0].playId);
    expect(ships(g)[0].damage).toBe(1);
    expect(ships(g, 2)[0].damage).toBe(1);
  });

  it("with no enemy space unit still damages itself once", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
    expect(ships(g)[0].damage).toBe(1);
  });
});
