import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const kw = (g: G, u: { cardId: string; playId: string }, k: string, p: 1 | 2 = 1) => HasKeyword(u.cardId, k, u.playId, p);


const C = Cards.units.sec.screechingTieFighter; // 2/1 Space
const SENTINEL = Cards.units.shd.phaseIIIDarkTrooper;
// SEC_185 Screeching TIE Fighter: "On Attack: You may choose a ground unit. If you do, it loses its keywords (and can't gain keywords) for this phase."
describe("SEC_185 Screeching TIE Fighter", () => {
  const setup = () => F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(2, SENTINEL));

  it("the chosen ground unit loses its keywords", async () => {
    const g = setup();
    expect(kw(g, units(g, 2)[0], "Sentinel", 2)).toBe(true);
    await F.attack(g, 1, space(g)[0].playId, "base");
    await F.yes(g, 1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(kw(g, units(g, 2)[0], "Sentinel", 2)).toBe(false);
    expect(me(g, 2).base.damage).toBe(2);
  });

  it("may be declined", async () => {
    const g = setup();
    await F.attack(g, 1, space(g)[0].playId, "base");
    await F.decline(g);
    expect(kw(g, units(g, 2)[0], "Sentinel", 2)).toBe(true);
    expect(me(g, 2).base.damage).toBe(2);
  });
});
