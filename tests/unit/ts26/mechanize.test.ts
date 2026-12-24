import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const BIG = Cards.units.hmw.coastalCatamarans; // 8/8 Ground, cost 7, Vehicle
const XP = Cards.upgrades.token.experience;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.mechanize;

describe("TS26_57 Mechanize", () => {
  it("plays a non-Vehicle unit from your discard pile and gives it an Experience token", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(1, BIG)
      .WithCardInDiscardForPlayer(1, MARINE));
    await play(g);
    const marine = g.state.player1.discard.find(c => c.cardId === MARINE)!.playId;
    expect(offered(g).length ? offered(g) : (F.prompt(g) as { eligiblePlayIds?: string[] }).eligiblePlayIds).toEqual([marine]);
    await F.pick(g, 1, marine);
    expect(F.ids(units(g))).toEqual([MARINE]);
    expect(F.upgradeIds(units(g)[0])).toEqual([XP]);
  });
});
