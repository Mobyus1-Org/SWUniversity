import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Rebel Trooper


const C = Cards.units.ts26.maulSentinel;

// TS26_30 Maul: "Sentinel. When Played: You may attack with another unit."
describe("TS26_30 Maul", () => {
  it("has Sentinel", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(HasKeyword(C, "Sentinel", units(g)[0].playId, 1)).toBe(true);
  });

  it("may attack with another ready unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g)[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(me(g, 2).base.damage).toBe(3);
    expect(units(g)[0].ready).toBe(false);
  });

  it("may be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(me(g, 2).base.damage).toBe(0);
  });

  it("is not offered with no other ready unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeFalsy();
  });
});
