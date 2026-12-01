import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, prompt } = F;

// LAW_221 Lieutenant Gorn — I Deserve Worse: 4/4 Ground, cost 3. "On Attack: Take control of an enemy Credit token."
const GORN = Cards.units.law.lieutenantGornIDeserveWorse;

describe("LAW_221 Lieutenant Gorn (I Deserve Worse)", () => {
  it("takes one of the opponent's Credit tokens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, GORN).WithCreditsForPlayer(2, 2).Build());
    await attackBase(g, 0);
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(prompt(g)).toBeNull();
  });

  it("control: with no enemy Credit nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, GORN).Build());
    await attackBase(g, 0);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("only ONE Credit per attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, GORN).WithCreditsForPlayer(2, 5).Build());
    await attackBase(g, 0);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player2.supplemental.creditTokens).toBe(4);
  });
});
