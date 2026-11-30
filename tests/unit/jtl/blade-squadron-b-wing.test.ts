import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, SHIELD } = F;
const BWING = Cards.units.jtl.bladeSquadronBWing;

// JTL_199 Blade Squadron B-Wing: cost 3, 3/3 Space. "When Played: If another player controls 3 or
// more exhausted units, give a Shield token to a unit."
const withEnemies = (exhausted: number, ready = 0) => {
  let b = board().WithCardInHandForPlayer(1, BWING).WithGroundUnitForPlayer(1, MARINE);
  for (let i = 0; i < exhausted; i++) b = b.WithGroundUnitForPlayer(2, MARINE, false);
  for (let i = 0; i < ready; i++) b = b.WithGroundUnitForPlayer(2, CSF, true);
  return load(b.Build());
};
type P = { fromPlayIds: string[] };

describe("JTL_199 Blade Squadron B-Wing", () => {
  it("3 exhausted enemy units: offers a Shield for ANY unit (friendly or enemy)", async () => {
    const g = withEnemies(3);
    await F.playFromHand(g);
    const ids = [...(F.prompt(g) as P).fromPlayIds].sort();
    const all = [...g.state.player1.groundArena, ...g.state.player1.spaceArena, ...g.state.player2.groundArena, ...g.state.player2.spaceArena].map(u => u.playId).sort();
    expect(ids).toEqual(all);
  });

  it("the chosen unit gets the Shield token", async () => {
    const g = withEnemies(3);
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("only 2 exhausted enemy units (plus ready ones): no Shield, no prompt", async () => {
    const g = withEnemies(2, 3);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("YOUR OWN exhausted units do not count", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BWING)
      .WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(1, MARINE, false)
      .WithGroundUnitForPlayer(1, MARINE, false).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
