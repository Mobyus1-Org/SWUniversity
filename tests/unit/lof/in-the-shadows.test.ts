import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_241 In the Shadows", () => {
  const HIDDEN = "LOF_190"; // Anakin Skywalker (Child) — Hidden
  it("gives Experience to up to 3 friendly Hidden units only", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, HIDDEN).WithGroundUnitForPlayer(1, HIDDEN).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.inTheShadows));
    await g.playCardFromHandAsync(1, 0);
    const [a, b] = g.state.player1.groundArena;
    await pick(g, 1, a.playId, b.playId);
    expect(g.state.player1.groundArena.map(u => u.upgrades.length)).toEqual([1, 1, 0]);
  });
});
