import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";

// HMW_152 Babwa Venomor — Burning Kashyyyk (Unit, cost 2, 4/4 Ground, unique)
//   "Overwhelm. When Played: An opponent creates a Beast token."

const BABWA = Cards.units.hmw.babwaVenomor;
const BEAST = Cards.units.token.beast;

describe("HMW_152 Babwa Venomor — Burning Kashyyyk", () => {
  it("has Overwhelm", () => {
    expect(HasOverwhelm(BABWA)).toBe(true);
  });

  it("When Played: the OPPONENT gets the Beast token, not you", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BABWA).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(ids(g.state.player2.groundArena)).toEqual([BEAST]);
    expect(ids(g.state.player1.groundArena)).toEqual([BABWA]);
  });
});
