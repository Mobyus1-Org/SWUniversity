import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_096 Obi-Wan Kenobi", () => {
  const sentinel = (g: ReturnType<typeof load>, i: number) => {
    const u = g.state.player1.groundArena[i];
    return HasSentinel(u.cardId, u.playId, 1);
  };
  it("gains Sentinel when you play him", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.lof.obiWanKenobi));
    await g.playCardFromHandAsync(1, 0);
    expect(sentinel(g, 0)).toBe(true);
  });
  it("gains Sentinel when you play another Force unit, not a non-Force one", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.obiWanKenobi).WithCardInHandForPlayer(1, MARINE)
      .WithCardInHandForPlayer(1, Cards.units.lof.younglingPadawan));
    await g.playCardFromHandAsync(1, 0);
    expect(sentinel(g, 0)).toBe(false);
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(sentinel(g, 0)).toBe(true);
  });
});
