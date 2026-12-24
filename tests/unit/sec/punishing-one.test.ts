import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 Trooper

describe("SEC_171 Punishing One", () => {
  it("gains Raid 1 for each damaged enemy unit and may ping 1 on attack", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.punishingOne)
      .WithGroundUnitForPlayer(2, BIG, true, 1).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await g.chooseYesAsync(1);
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player2.groundArena[1].playId] });
    expect(g.state.player2.groundArena[1].damage).toBe(1);
    expect(g.state.player2.base.damage).toBe(5); // 3 printed + Raid 2 (both enemies now damaged)
  });
  it("may deal 1 damage when played, and may skip", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.punishingOne));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player2.groundArena[0].playId] });
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    const h = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.punishingOne));
    await h.playCardFromHandAsync(1, 0);
    await h.chooseOptionAsync(1, "No");
    expect(h.state.player2.groundArena[0].damage).toBe(0);
  });
});
