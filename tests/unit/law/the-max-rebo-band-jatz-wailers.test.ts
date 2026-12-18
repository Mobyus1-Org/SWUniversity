import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board } from "../priority-fixtures";

// LAW_071 The Max Rebo Band — Jatz-Wailers (Unit, cost 3, 1/5 Ground, unique)
//   "When the regroup phase starts: Create a Credit token."

const BAND = Cards.units.law.maxReboBandJatzWailers;
const MARINE = Cards.units.sor.battlefieldMarine;

async function toRegroup(g: GameTestAdapter) {
  await g.dispatchAsync(1, "pass-action", {});
  await g.dispatchAsync(2, "pass-action", {});
}

describe("LAW_071 The Max Rebo Band — Jatz-Wailers", () => {
  it("creates a Credit token for its controller when the regroup phase starts", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, BAND).WithInitiativePlayerBeing(1).Build());

    await toRegroup(g);

    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(1);
    expect(g.state.player2.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("control: without the Band no Credit is created", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, MARINE).WithInitiativePlayerBeing(1).Build());

    await toRegroup(g);

    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("an ENEMY Band gives the credit to ITS controller", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(2, BAND).WithInitiativePlayerBeing(1).Build());

    await toRegroup(g);

    expect(g.state.player2.supplemental.creditTokens ?? 0).toBe(1);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });
});
