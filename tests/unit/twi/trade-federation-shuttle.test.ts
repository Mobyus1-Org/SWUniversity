import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_060 Trade Federation Shuttle", () => {
  it("creates a Battle Droid if you control a damaged unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG, true, 1).WithCardInHandForPlayer(1, Cards.units.twi.tradeFederationShuttle));
    await g.playCardFromHandAsync(1, 0);
    expect(ids(g.state.player1.groundArena)).toContain("TWI_T01");
  });
  it("creates none otherwise", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.twi.tradeFederationShuttle));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
