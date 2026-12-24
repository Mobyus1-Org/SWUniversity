import { BASE_NEXT_HIT_PREVENTED } from "@/server/engine/core-functions";
import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { board, load } from "../priority-fixtures";


describe("TS26_19 Coleman Trebor", () => {
  it("deals 1 to the enemy base and heals 1", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithCardInHandForPlayer(1, Cards.units.ts26.colemanTrebor));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player2.base.damage).toBe(1);
    expect(g.state.player1.base.damage).toBe(4);
  });
  it("has Hidden", async () => {
    expect(HasHidden(Cards.units.ts26.colemanTrebor)).toBe(true);
  });
  it("heals nothing when the damage is prevented", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithCardInHandForPlayer(1, Cards.units.ts26.colemanTrebor));
    g.state.currentEffects.push({ cardId: BASE_NEXT_HIT_PREVENTED, duration: "Phase", affectedPlayer: 2 });
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player2.base.damage).toBe(0);
    expect(g.state.player1.base.damage).toBe(5);
  });
});
