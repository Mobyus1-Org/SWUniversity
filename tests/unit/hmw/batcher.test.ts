import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const bases = () => F.board().MyBase(Cards.bases.common.blue30HP, 10).TheirBase(Cards.bases.common.green30HP, 10);
const C = Cards.units.hmw.batcher;

describe("HMW_083 Batcher", () => {
  it("gets +1/+0 while defending", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 2, units(g, 2)[0].playId, units(g)[0].playId);
    expect(units(g, 2)[0].damage).toBe(3);
  });

  it("attacks with its printed power and has Restore 1", async () => {
    const g = F.load(bases().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, units(g)[0].playId, "base");
    expect(g.state.player2.base.damage).toBe(12);
    expect(g.state.player1.base.damage).toBe(9);
  });
});
