import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const WAMPA = Cards.units.sor.wampa; // 4/5 Ground
const kw = (g: G, u: { cardId: string; playId: string }, k: string, p: 1 | 2 = 1) => HasKeyword(u.cardId, k, u.playId, p);


const C = Cards.units.ts26.jangoFett; // 5/5
// TS26_75 Jango Fett: "While an enemy unit has attacked your base this phase, this unit gains Ambush. On Attack: Give an enemy unit –3/–0 for this phase."
describe("TS26_75 Jango Fett", () => {
  it("has Ambush only after an enemy unit attacked your base this phase", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    expect(kw(g, units(g)[0], "Ambush")).toBe(false);
    await g.dispatchAsync(1, "pass-action", {});
    await F.attack(g, 2, units(g, 2)[0].playId, "base");
    expect(kw(g, units(g)[0], "Ambush")).toBe(true);
  });

  it("On Attack gives an enemy unit -3/-0", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, WAMPA));
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.power(units(g, 2)[0])).toBe(1);
  });

  it("no enemy unit: the attack just happens", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(me(g, 2).base.damage).toBe(5);
  });
});
