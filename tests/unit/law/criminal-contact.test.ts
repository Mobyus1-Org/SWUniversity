import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const C = Cards.units.law.criminalContact;

describe("LAW_258 Criminal Contact", () => {
  const ready = (g: G) => g.state.player1.resources.filter(r => r.ready).length;

  it("On Attack: pay 2 to create a Credit token", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.yes(g, 1);
    expect(ready(g)).toBe(12);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player2.base.damage).toBe(1);
  });

  it("may be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.decline(g);
    expect(ready(g)).toBe(14);
  });

  it("is not offered when you cannot pay 2", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    g.state.player1.resources.forEach((r, i) => { r.ready = i === 0; });
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(F.prompt(g)).toBeFalsy();
  });
});
