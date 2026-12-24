import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const C = Cards.units.ash.mayorsMajordomo;

describe("ASH_217 Mayor's Majordomo", () => {
  it("Action: discard a card to exhaust a unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, CSF));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: units(g)[0].playId });
    await g.chooseCardFromHandAsync(1, 0);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)[0].ready).toBe(false);
    expect(units(g)[0].ready).toBe(false);
    expect(hand(g)).toHaveLength(0);
  });

  it("cannot be used with an empty hand", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: units(g)[0].playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(units(g)[0].ready).toBe(true);
  });
});
