import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, playFromHand, prompt } = F;

// LAW_092 Two-Faced Troig: 2/4 Ground, cost 3. "Sentinel. When Played: You may have an opponent take
// control of this unit. If you do, create 2 Credit tokens."
const TROIG = Cards.units.law.twoFacedTroig;

describe("LAW_092 Two-Faced Troig", () => {
  it("giving him away hands control to the opponent and creates 2 Credit tokens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TROIG).Build());
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena[0].cardId).toBe(TROIG);
    expect(g.state.player2.groundArena[0].controller).toBe(2);
    expect(g.state.player2.groundArena[0].owner).toBe(1);
    expect(g.state.player1.supplemental.creditTokens).toBe(2);
  });

  it("declining keeps him and creates no Credit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TROIG).Build());
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena[0].cardId).toBe(TROIG);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
    expect(prompt(g)).toBeNull();
  });

  it("Sentinel is registered", () => {
    expect(HasSentinel(TROIG)).toBe(true);
  });
});
