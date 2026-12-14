import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const PREP = Cards.upgrades.ic27.preparation;

// IC27_174 Preparation (reprint of ASH_228): Upgrade +2/+1. "When Played: Exhaust attached unit."
describe("IC27_174 Preparation", () => {
  it("gives +2/+1 and exhausts the attached unit when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PREP).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    const unit = g.state.player1.groundArena[0];
    expect(unit.upgrades.some(u => u.cardId === PREP)).toBe(true);
    expect(F.power(unit)).toBe(5);
    expect(F.hp(unit)).toBe(4);
    expect(unit.ready).toBe(false);
  });

  it("control: a unit that already carries the upgrade is not exhausted by merely existing", () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(PREP, 1)]).Build());
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
