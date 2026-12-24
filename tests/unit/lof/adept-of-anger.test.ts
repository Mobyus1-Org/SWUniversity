import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, setForce } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LOF_178 Adept of Anger", () => {
  it("uses the Force and exhausts to exhaust a unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.adeptOfAnger).WithGroundUnitForPlayer(2, BIG));
    setForce(g, 1);
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.lof.adeptOfAnger, playId: g.state.player1.groundArena[0].playId });
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("is unavailable without the Force", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.adeptOfAnger).WithGroundUnitForPlayer(2, BIG));
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.lof.adeptOfAnger, playId: g.state.player1.groundArena[0].playId });
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });
});
