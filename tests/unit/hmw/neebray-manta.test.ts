import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt } from "../priority-fixtures";

// HMW_189 Neebray Manta (Unit, cost 8, 7/6 Space, Aggression) — "When Played: Draw 3 cards."

const MANTA = Cards.units.hmw.neebrayManta;
const MARINE = Cards.units.sor.battlefieldMarine;

describe("HMW_189 Neebray Manta", () => {
  it("When Played: draws 3 cards for its controller only", async () => {
    const g = new GameTestAdapter();
    let b = board().WithCardInHandForPlayer(1, MANTA);
    for (let i = 0; i < 4; i++) b = b.WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE);
    g.loadNewState(b.Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.hand).toHaveLength(3);
    expect(g.state.player1.deck).toHaveLength(1);
    expect(g.state.player2.hand).toHaveLength(0);
    expect(g.state.player2.deck).toHaveLength(4);
  });

  it("draws once per card — it does not draw 6 (the preview/drain double-run guard)", async () => {
    const g = new GameTestAdapter();
    let b = board().WithCardInHandForPlayer(1, MANTA);
    for (let i = 0; i < 8; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
    g.loadNewState(b.Build());

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.hand).toHaveLength(3);
  });
});
