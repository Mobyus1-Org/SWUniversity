import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const RENEW = Cards.events.hmw.renew;
const WEAKNESS = Cards.units.token.weakness;
const NON_CONDITION = Cards.upgrades.hmw.enraged;

// HMW_267 Renew — Heroism, cost 2, Event. "You may defeat a Condition upgrade. Heal 3 damage from
// your base." The heal is its own sentence: it happens whether or not anything was defeated.
const game = (...ups: [string, 1 | 2][]) => {
  let b = board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, RENEW)
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF);
  for (const [u, side] of ups) b = b.WithUpgradesOnGroundUnitForPlayer(side, 0, [F.up(u, side)]);
  return load(b.Build());
};
type P = { fromPlayIds: string[] };

describe("HMW_267 Renew", () => {
  it("defeats a Condition upgrade (a Weakness token) and heals 3 from your base", async () => {
    const g = game([WEAKNESS, 2]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].upgrades[0].playId]);
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(0);
    expect(g.state.player1.base.damage).toBe(10 - 3);
  });

  it("works on a friendly Condition too", async () => {
    const g = game([WEAKNESS, 1]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].upgrades[0].playId]);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
  });

  it("declining the defeat still heals 3", async () => {
    const g = game([WEAKNESS, 2]);
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(1);
    expect(g.state.player1.base.damage).toBe(7);
  });

  it("a non-Condition upgrade is not offered; with no Condition anywhere there is no prompt but still a heal", async () => {
    const g = game([NON_CONDITION, 2]);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.base.damage).toBe(7);
  });

  it("only Conditions are in the list when both kinds are out", async () => {
    const g = game([WEAKNESS, 2], [NON_CONDITION, 1]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toEqual([g.state.player2.groundArena[0].upgrades[0].playId]);
  });

  it("heals YOUR base, not theirs", async () => {
    const g = game();
    await F.playFromHand(g);
    expect(g.state.player2.base.damage).toBe(10);
  });
});
