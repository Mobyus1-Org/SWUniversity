import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const ships = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const C = Cards.units.ts26.wartimePirate;

describe("TS26_66 Wartime Pirate", () => {
  it("On Attack: the opponent deals 1 damage to a unit of their choice, then the attack continues", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C));
    await F.attack(g, 1, ships(g)[0].playId, "base");
    await F.pick(g, 2, ships(g)[0].playId);
    expect(ships(g)[0].damage).toBe(1);
    expect(g.state.player2.base.damage).toBe(5); // 4 power, +1 from this board's leader now that it is damaged
  });
});
