import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_142 Adi Gallia", () => {
  it("deals 1 damage to the base of an opponent who plays an event", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, Cards.units.lof.adiGallia).WithCardInHandForPlayer(1, Cards.events.lof.rampage));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage).toBe(1);
    expect(g.state.player2.base.damage).toBe(0);
  });
  it("ignores your own events and the opponent's units", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.adiGallia).WithCardInHandForPlayer(1, Cards.events.lof.rampage));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.base.damage + g.state.player2.base.damage).toBe(0);
    const h = load(board().WithGroundUnitForPlayer(2, Cards.units.lof.adiGallia).WithCardInHandForPlayer(1, MARINE));
    await h.playCardFromHandAsync(1, 0);
    expect(h.state.player1.base.damage).toBe(0);
  });
});
