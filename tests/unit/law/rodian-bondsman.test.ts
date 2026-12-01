import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE } = F;

// LAW_116 Rodian Bondsman — 2/3 Ground, cost 2. "When Defeated: Each player creates a Credit token."
const BONDSMAN = Cards.units.law.rodianBondsman;

describe("LAW_116 Rodian Bondsman", () => {
  it("when defeated, EACH player creates a Credit token", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BONDSMAN).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
    expect(prompt(g)).toBeNull();
  });

  it("works the same when the OPPONENT defeats it", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BONDSMAN).WithCardInHandForPlayer(2, Cards.events.sor.vanquish)
      .FillResourcesForPlayer(2, MARINE, 14).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.groundArena[0].playId], 2);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
  });

  it("control: nothing happens while it is alive", () => {
    const g = load(board().WithGroundUnitForPlayer(1, BONDSMAN).Build());
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });
});
