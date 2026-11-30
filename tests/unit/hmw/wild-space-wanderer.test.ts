import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const WANDERER = Cards.units.hmw.wildSpaceWanderer;
const TRAP = Cards.upgrades.hmw.trapField;   // Fortify — can sit on a base
const CHEAP = Cards.upgrades.hmw.enraged;

// HMW_270 Wild Space Wanderer — no aspects, cost 3, 3/2 Space. "When Played: You may defeat an
// upgrade on a base." Only upgrades attached to a BASE (either player's) are legal.
const game = (opts: { mine?: boolean; theirs?: boolean; onUnit?: boolean }) => {
  let b = board().WithCardInHandForPlayer(1, WANDERER).WithGroundUnitForPlayer(1, MARINE);
  if (opts.mine) b = b.WithUpgradesOnBaseForPlayer(1, [F.up(TRAP, 1)]);
  if (opts.theirs) b = b.WithUpgradesOnBaseForPlayer(2, [F.up(TRAP, 2)]);
  if (opts.onUnit) b = b.WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(CHEAP, 1)]);
  return load(b.Build());
};
type P = { fromPlayIds: string[] };

describe("HMW_270 Wild Space Wanderer", () => {
  it("defeats an upgrade on the enemy base", async () => {
    const g = game({ theirs: true });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.base.upgrades![0].playId]);
    expect(g.state.player2.base.upgrades ?? []).toHaveLength(0);
  });

  it("also offers an upgrade on its own controller's base", async () => {
    const g = game({ mine: true, theirs: true });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toHaveLength(2);
  });

  it("an upgrade on a UNIT is not offered, so with only that there is no offer", async () => {
    const g = game({ onUnit: true });
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });

  it("may be declined", async () => {
    const g = game({ theirs: true });
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(g.state.player2.base.upgrades ?? []).toHaveLength(1);
  });
});
