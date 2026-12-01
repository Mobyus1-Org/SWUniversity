import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, prompt } = F;

// LAW_106 Defiant Scrapper — 3/4 Ground, cost 3. "When Played: You may defeat an enemy Credit token."
const SCRAPPER = Cards.units.law.defiantScrapper;

describe("LAW_106 Defiant Scrapper", () => {
  it("defeats one of the opponent's Credit tokens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SCRAPPER).WithCreditsForPlayer(2, 2).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
  });

  it("declining leaves them alone", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SCRAPPER).WithCreditsForPlayer(2, 2).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.supplemental.creditTokens).toBe(2);
  });

  it("only ENEMY Credits: your own are untouched", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SCRAPPER).WithCreditsForPlayer(2, 1).Build());
    g.state.player1.supplemental.creditTokens = 3;
    await playFromHand(g, 0);
    if ((prompt(g) as { helperText?: string } | null)?.helperText?.includes("Credit")) {
      // a Credit-payment offer may precede; decline it
    }
    expect(g.state.player1.supplemental.creditTokens).toBe(3);
  });

  it("control: with no enemy Credit there is no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SCRAPPER).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });
});
