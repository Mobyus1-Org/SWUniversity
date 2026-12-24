import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, upgradeIds, decline } from "../priority-fixtures";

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
  it("counts a friendly unit that was captured", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sor.battlefieldMarine).WithActivePlayer(2)
      .WithCardInHandForPlayer(2, "SEC_253").WithCardInHandForPlayer(1, Cards.events.lof.disturbanceInTheForce));
    await g.playCardFromHandAsync(2, 0);
    if (prompt(g)?.fromPlayIds) await pick(g, 2, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(0);
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
  it("may skip the Shield and still gets the Force", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "LOF_216"));
    g.state.roundState.cardsLeftPlayThisPhase.push({ playId: "gone", cardId: "SOR_095", fromPlayer: 1, reason: "defeated" });
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
