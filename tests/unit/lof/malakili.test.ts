import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_108 Malakili", () => {
  const WAMPA = Cards.units.sor.wampa; // Creature, cost 4
  const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;
  const playedCost = async (malakili: boolean) => {
    let b = board().WithCardInHandForPlayer(1, WAMPA).WithCardInHandForPlayer(1, WAMPA);
    if (malakili) b = b.WithGroundUnitForPlayer(1, Cards.units.lof.malakili);
    const g = load(b);
    await g.playCardFromHandAsync(1, 0);
    const first = spent(g);
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    return [first, spent(g) - first];
  };
  it("discounts only the first Creature unit each phase", async () => {
    const [first, second] = await playedCost(true);
    const [base] = await playedCost(false);
    expect([first, second]).toEqual([base - 1, base]);
  });
  it("prevents friendly Creature damage to friendly units, not to enemies", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.bendu).WithGroundUnitForPlayer(1, Cards.units.lof.malakili)
      .WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.groundArena[1].damage).toBe(0);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
});
