import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const DROID = Cards.units.token.battleDroid;


const C = Cards.events.ts26.backedByBlackSun;
// TS26_70 Backed by Black Sun: "Deal 1 damage to an enemy unit. You may deal damage to a unit equal to the number of damaged enemy units."
describe("TS26_70 Backed by Black Sun", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH).WithGroundUnitForPlayer(2, TOUGH));

  it("1 damage, then damage equal to the damaged enemy units", async () => {
    const g = setup();
    units(g, 2)[1].damage = 1;
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].damage).toBe(1 + 2);
  });

  it("the second damage may be declined", async () => {
    const g = setup();
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    await F.decline(g);
    expect(units(g, 2)[0].damage).toBe(1);
  });

  it("an enemy unit defeated by the first damage does not count", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, DROID).WithGroundUnitForPlayer(2, TOUGH));
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(1);
    expect(F.prompt(g)).toBeFalsy();
  });
});
