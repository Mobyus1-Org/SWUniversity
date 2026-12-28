import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const WAMPA = Cards.units.sor.wampa; // 4/5 Ground


const C = Cards.events.lof.impossibleEscape;
const choose = (g: G, id: string) => g.chooseOptionAsync(1, id);
// LOF_218 Impossible Escape: "You may either exhaust a friendly unit or use the Force. If you do either, exhaust an enemy unit and draw a card."
describe("LOF_218 Impossible Escape", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, TOUGH)
    .WithCardInDeckForPlayer(1, WAMPA));

  it("exhaust a friendly unit: exhaust an enemy and draw", async () => {
    const g = setup();
    await play(g);
    await choose(g, "unit");
    await F.pick(g, 1, units(g)[0].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g)[0].ready).toBe(false);
    expect(units(g, 2)[0].ready).toBe(false);
    expect(me(g).hand.map(c => c.cardId)).toEqual([WAMPA]);
  });

  it("use the Force instead", async () => {
    const g = setup();
    F.setForce(g, 1);
    await play(g);
    await choose(g, "force");
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(me(g).supplemental.forceToken).toBeFalsy();
    expect(units(g)[0].ready).toBe(true);
    expect(me(g).hand).toHaveLength(1);
  });

  it("may do neither", async () => {
    const g = setup();
    await play(g);
    await choose(g, "skip");
    expect(units(g, 2)[0].ready).toBe(true);
    expect(me(g).hand).toHaveLength(0);
  });

  it("still draws with no enemy unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, WAMPA));
    F.setForce(g, 1);
    await play(g);
    await choose(g, "force");
    expect(me(g).hand).toHaveLength(1);
  });
});
