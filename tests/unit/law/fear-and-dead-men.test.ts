import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const ready = (g: G, p: 1 | 2 = 1) => me(g, p).resources.filter(r => r.ready).length;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const XWING = Cards.units.token.xWing; // 2/2 Space


const C = Cards.events.law.fearAndDeadMen;
// LAW_179 Fear and Dead Men: "This card costs 1 resource less to play for each card discarded from your hand this phase. Deal 4 damage to each enemy ground unit."
describe("LAW_179 Fear and Dead Men", () => {
  it("4 damage to each enemy ground unit only", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, TOUGH).WithSpaceUnitForPlayer(2, XWING));
    await play(g);
    expect(units(g, 2).map(u => u.damage)).toEqual([4]); // the Marine was swept
    expect(units(g)[0].damage).toBe(0);
    expect(space(g, 2)[0].damage).toBe(0);
  });

  it("costs 1 less for each card discarded from your hand this phase", async () => {
    const spent = async (discards: number) => {
      const g = F.load(F.board().WithCardInHandForPlayer(1, C));
      for (let i = 0; i < discards; i++) g.state.roundState.cardsDiscardedThisPhase.push({ player: 1, cardId: MARINE, playId: `x${i}`, from: "Hand" });
      const before = ready(g);
      await play(g);
      return before - ready(g);
    };
    expect(await spent(2)).toBe(await spent(0) - 2);
  });
});
