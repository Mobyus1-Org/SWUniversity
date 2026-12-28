import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ts26.assaultLanderLaat;

describe("TS26_23 Assault Lander LAAT", () => {
  it("creates 2 Clone Troopers when played and takes 4 damage at regroup", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena).toHaveLength(3);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.state.player1.groundArena.find(u => u.cardId === C)?.damage).toBe(4);
  });
});
