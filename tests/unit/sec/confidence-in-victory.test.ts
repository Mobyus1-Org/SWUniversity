import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.events.sec.confidenceInVictory;

describe("SEC_145 Confidence in Victory", () => {
  it("wins at regroup if only you have units in the chosen arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithSpaceUnitForPlayer(1, Cards.units.sor.tieLnFighter));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "space");
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.state.defeatedPlayers).toContain(2);
  });

  it("can only be your first action", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "claim-initiative", {});
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
  });
});
