import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, prompt, MARINE } = F;

// LAW_107 Swoop Bike Marauder — 4/4 Ground, cost 4. "On Attack: Draw a card."
const BIKE = Cards.units.law.swoopBikeMarauder;

describe("LAW_107 Swoop Bike Marauder", () => {
  it("On Attack draws a card", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIKE).WithCardInDeckForPlayer(1, MARINE).Build());
    const hand = g.state.player1.hand.length;
    await attackBase(g, 0);
    expect(g.state.player1.hand.length).toBe(hand + 1);
    expect(prompt(g)).toBeNull();
  });

  it("control: another unit's attack draws nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIKE).WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE).Build());
    const hand = g.state.player1.hand.length;
    await attackBase(g, 1);
    expect(g.state.player1.hand.length).toBe(hand);
  });
});
