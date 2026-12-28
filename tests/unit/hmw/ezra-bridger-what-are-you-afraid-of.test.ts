import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;


const C = Cards.units.hmw.ezraBridgerFear;
const beasts = (g: G) => units(g).filter(u => u.cardId === Cards.units.token.beast).length;
// HMW_168 Ezra Bridger: "When you take the initiative: You may deal 3 damage to your base. If you do, create a Beast token."
describe("HMW_168 Ezra Bridger", () => {
  const claim = (g: G) => g.dispatchAsync(1, "claim-initiative", {});

  it("may deal 3 damage to your base for a Beast", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await claim(g);
    await F.yes(g, 1);
    expect(me(g).base.damage).toBe(3);
    expect(beasts(g)).toBe(1);
  });

  it("may be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await claim(g);
    await F.decline(g);
    expect(me(g).base.damage).toBe(0);
    expect(beasts(g)).toBe(0);
  });
});
