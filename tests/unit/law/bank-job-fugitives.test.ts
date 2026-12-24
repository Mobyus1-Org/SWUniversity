import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.law.bankJobFugitives;

describe("LAW_262 Bank Job Fugitives", () => {
  it("When Played: creates a Credit token", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    if (F.prompt(g)?.type === "Option") await F.no(g, 1);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(1);
  });
});
