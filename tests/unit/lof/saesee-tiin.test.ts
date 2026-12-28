import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.units.lof.saeseeTiin;

// LOF_167 Saesee Tiin: "When Played: If you have the initiative, deal 1 damage to each of up to 3 units."
describe("LOF_167 Saesee Tiin", () => {
  const withInitiative = (b: ReturnType<typeof F.board>) => b.WithInitiativePlayerBeing(1).WithInitiativeClaimed();

  it("with the initiative, 1 damage to each chosen unit (up to 3)", async () => {
    const g = F.load(withInitiative(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH).WithGroundUnitForPlayer(2, TOUGH)
      .WithGroundUnitForPlayer(1, TOUGH)));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g, 2)[0].playId, units(g, 2)[1].playId, units(g)[0].playId);
    expect(units(g, 2).map(u => u.damage)).toEqual([1, 1]);
    expect(units(g)[0].damage).toBe(1);
  });

  it("can choose fewer than 3, or none", async () => {
    const g = F.load(withInitiative(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH)));
    await g.playCardFromHandAsync(1, 0);
    await F.chooseNothing(g);
    expect(units(g, 2)[0].damage).toBe(0);
  });

  it("a lethal 1 damage defeats the unit", async () => {
    const g = F.load(withInitiative(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE)));
    units(g, 2)[0].damage = 2;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(0);
  });

  it("without the initiative nothing happens", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH).WithInitiativePlayerBeing(2).WithInitiativeClaimed());
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeFalsy();
    expect(units(g, 2)[0].damage).toBe(0);
  });
});
