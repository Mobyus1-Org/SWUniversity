import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_216 Disturbance in the Force", () => {
  const build = () => load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.disturbanceInTheForce));
  it("does nothing if no friendly unit left play", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("creates the Force and may give a Shield", async () => {
    const g = build();
    g.state.roundState.cardsLeftPlayThisPhase.push({ playId: "gone", cardId: MARINE, fromPlayer: 1, reason: "defeated" } as never);
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.token.shield]);
  });
});
