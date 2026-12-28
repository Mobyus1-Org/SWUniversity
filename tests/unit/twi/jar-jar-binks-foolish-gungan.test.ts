import { describe, it, expect, vi, afterEach } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
afterEach(() => { vi.restoreAllMocks(); });


const C = Cards.units.twi.jarJarBinks;

// TWI_202 Jar Jar Binks (Foolish Gungan): "On Attack: Deal 2 damage to a random unit or base."
describe("TWI_202 Jar Jar Binks (Foolish Gungan)", () => {
  const setup = () => F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));

  it("can hit a unit (random pick = the enemy unit)", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(units(g, 2)[0].damage).toBe(2);
    expect(me(g, 2).base.damage).toBe(2); // his own combat damage only
  });

  it("can hit a base (random pick = the last candidate, the enemy base)", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(units(g, 2)[0].damage).toBe(0);
    expect(me(g, 2).base.damage).toBe(2 + 2);
  });

  it("can hit his own side (random pick = himself) and a lethal hit defeats the unit", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    units(g)[0].damage = 1; // 2/3 with 1 damage: 2 more is lethal
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(units(g)).toHaveLength(0);
  });
});
