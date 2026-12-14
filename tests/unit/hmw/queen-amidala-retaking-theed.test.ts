import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;
const QUEEN = Cards.units.hmw.queenAmidalaRetakingTheed;
const FORTIFY = Cards.upgrades.hmw.allianceShieldGenerator;

const ready = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => r.ready).length;

async function costToPlay(b: ReturnType<typeof board>): Promise<number> {
  const g = load(b.WithCardInHandForPlayer(1, QUEEN).Build());
  const before = ready(g);
  await F.playFromHand(g);
  expect(g.state.player1.groundArena.map(u => u.cardId)).toEqual([QUEEN]);
  return before - ready(g);
}

// HMW_260 Queen Amidala (Retaking Theed): "If you control an upgraded base, this unit costs 2 resources
// less to play. Restore 2"
describe("HMW_260 Queen Amidala (Retaking Theed)", () => {
  it("costs 2 resources less while you control an upgraded base", async () => {
    const full = await costToPlay(board());
    const discounted = await costToPlay(board().WithUpgradesOnBaseForPlayer(1, [F.up(FORTIFY, 1)]));
    expect(discounted).toBe(full - 2);
  });

  it("an upgrade on the OPPONENT's base does not discount her", async () => {
    const full = await costToPlay(board());
    const theirs = await costToPlay(board().WithUpgradesOnBaseForPlayer(2, [F.up(FORTIFY, 2)]));
    expect(theirs).toBe(full);
  });

  it("Restore 2: attacking heals 2 damage from your base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, QUEEN).Build());
    await F.attackBase(g);
    expect(g.state.player1.base.damage).toBe(8); // 10 − 2
    expect(g.state.player2.base.damage).toBe(14); // 10 + 4
  });
});
