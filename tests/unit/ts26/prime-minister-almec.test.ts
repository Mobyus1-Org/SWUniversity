import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const WAMPA = Cards.units.sor.wampa; // 4/5 Ground
const XWING = Cards.units.token.xWing; // 2/2 Space
const kw = (g: G, u: { cardId: string; playId: string }, k: string, p: 1 | 2 = 1) => HasKeyword(u.cardId, k, u.playId, p);


const C = Cards.units.ts26.primeMinisterAlmec; // 2/4 Ground
// TS26_28 Prime Minister Almec: "Saboteur. When Played: Give a friendly unit +2/+2 for this phase. Exhaust each enemy unit in its arena with less power than it."
describe("TS26_28 Prime Minister Almec", () => {
  it("has Saboteur", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(kw(g, units(g)[0], "Saboteur")).toBe(true);
  });

  it("+2/+2, then exhausts only weaker enemies in that arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, Cards.units.sor.wampa).WithSpaceUnitForPlayer(2, XWING));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId); // Marine 3 -> 5 power
    expect(F.power(units(g)[0])).toBe(5);
    expect(units(g, 2)[0].ready).toBe(false); // 3 power
    expect(units(g, 2)[1].ready).toBe(false); // Wampa 4 power
    expect(space(g, 2)[0].ready).toBe(true); // other arena
  });

  it("equal or greater power is left alone", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, WAMPA));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId); // Almec 2 -> 4, Wampa 4
    expect(units(g, 2)[0].ready).toBe(true);
  });
});
