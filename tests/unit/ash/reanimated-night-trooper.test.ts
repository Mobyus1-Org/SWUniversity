import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground
const WAMPA = Cards.units.sor.wampa;


const C = Cards.units.ash.reanimatedNightTrooper; // 2/2 Ground

// ASH_045 Reanimated Night Trooper: "When Defeated: Look at the top card of a deck. You may discard it."
describe("ASH_045 Reanimated Night Trooper", () => {
  const setup = () => F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE)
    .WithCardInDeckForPlayer(1, WAMPA).WithCardInDeckForPlayer(2, MARINE));
  const dieOnAttack = async (g: G) => { await F.attack(g, 1, units(g)[0].playId, units(g, 2)[0].playId); };

  it("may discard the top card of the opponent's deck", async () => {
    const g = setup();
    await dieOnAttack(g);
    await g.chooseOptionAsync(1, "2");
    expect(F.prompt(g)?.type).toBe("Option");
    await F.yes(g, 1);
    expect(me(g, 2).deck).toHaveLength(0);
    expect(me(g, 2).discard.map(c => c.cardId)).toContain(MARINE);
    expect(me(g).deck).toHaveLength(1);
  });

  it("may discard the top card of your own deck", async () => {
    const g = setup();
    await dieOnAttack(g);
    await g.chooseOptionAsync(1, "1");
    await F.yes(g, 1);
    expect(me(g).deck).toHaveLength(0);
    expect(me(g).discard.map(c => c.cardId)).toContain(WAMPA);
    expect(me(g, 2).deck).toHaveLength(1);
  });

  it("may leave it where it is", async () => {
    const g = setup();
    await dieOnAttack(g);
    await g.chooseOptionAsync(1, "2");
    await F.decline(g);
    expect(me(g, 2).deck).toHaveLength(1);
  });

  it("goes straight to the one deck that has cards", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE));
    await dieOnAttack(g);
    expect(F.prompt(g)?.type).toBe("Option");
  });
});
