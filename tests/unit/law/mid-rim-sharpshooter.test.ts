import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const ready = (g: G, p: 1 | 2 = 1) => me(g, p).resources.filter(r => r.ready).length;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const kw = (g: G, u: { cardId: string; playId: string }, k: string, p: 1 | 2 = 1) => HasKeyword(u.cardId, k, u.playId, p);


const C = Cards.units.law.midRimSharpshooter;
// LAW_193 Mid Rim Sharpshooter: "Saboteur. When Played: You may pay 1 resource. If you do, an opponent discards a card from their hand."
describe("LAW_193 Mid Rim Sharpshooter", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE));

  it("has Saboteur", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(kw(g, units(g)[0], "Saboteur")).toBe(true);
  });

  it("pay 1: the opponent discards", async () => {
    const g = setup();
    await play(g);
    const before = ready(g);
    await F.yes(g, 1);
    await discardAt(g, 0, 2);
    expect(before - ready(g)).toBe(1);
    expect(me(g, 2).hand).toHaveLength(0);
  });

  it("may be declined", async () => {
    const g = setup();
    await play(g);
    await F.decline(g);
    expect(me(g, 2).hand).toHaveLength(1);
  });

  it("not offered against an empty hand", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
  });
});
