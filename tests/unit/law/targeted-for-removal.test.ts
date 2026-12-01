import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, up, CSF, MARINE } = F;

// LAW_141 Targeted For Removal — Upgrade, cost 3. "Attached unit gains: 'When Defeated: An opponent creates
// Credit tokens equal to this unit's cost.'"
const TFR = Cards.upgrades.law.targetedForRemoval;

function game(unit = CSF) {
  const g = load(board().WithGroundUnitForPlayer(1, unit).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
  g.state.player1.groundArena[0].upgrades.push(up(TFR, 1));
  return g;
}
const kill = async (g: ReturnType<typeof load>) => {
  await playFromHand(g, 0);
  await pick(g, [g.state.player1.groundArena[0].playId]);
};

describe("LAW_141 Targeted For Removal", () => {
  it("when the unit is defeated an OPPONENT creates Credits equal to its cost (4)", async () => {
    const g = game();
    await kill(g);
    expect(g.state.player2.supplemental.creditTokens).toBe(4);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("the amount follows the unit's cost (a 2-cost Marine → 2)", async () => {
    const g = game(MARINE);
    await kill(g);
    expect(g.state.player2.supplemental.creditTokens).toBe(2);
  });

  it("two copies hand over twice as many", async () => {
    const g = game();
    g.state.player1.groundArena[0].upgrades.push(up(TFR, 1));
    await kill(g);
    expect(g.state.player2.supplemental.creditTokens).toBe(8);
  });

  it("control: no Credits while the unit is alive", () => {
    const g = game();
    expect(g.state.player2.supplemental.creditTokens ?? 0).toBe(0);
  });

  it("control: a unit without the upgrade gives nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CSF).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    await kill(g);
    expect(g.state.player2.supplemental.creditTokens ?? 0).toBe(0);
  });
});
