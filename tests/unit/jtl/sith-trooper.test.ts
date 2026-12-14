import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const TROOPER = Cards.units.jtl.sithTrooper;

// JTL_238 Sith Trooper (3/3 Ground, cost 3): "On Attack: This unit gets +1/+0 for this attack for each
// damaged unit the defending player controls."
describe("JTL_238 Sith Trooper", () => {
  it("gets +1/+0 per damaged enemy unit when attacking the base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, TROOPER)
      .WithGroundUnitForPlayer(2, CSF, true, 1).WithGroundUnitForPlayer(2, CSF, true, 2).WithGroundUnitForPlayer(2, CSF).Build());
    const before = g.state.player2.base.damage;
    await F.attackBase(g);
    expect(g.state.player2.base.damage - before).toBe(5); // 3 + 2 damaged units
  });

  it("control: undamaged enemy units add nothing, and the bonus ends with the attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, TROOPER).WithGroundUnitForPlayer(2, CSF).Build());
    const before = g.state.player2.base.damage;
    await F.attackBase(g);
    expect(g.state.player2.base.damage - before).toBe(3);
    expect(F.power(g.state.player1.groundArena[0])).toBe(3);
  });

  it("friendly damaged units don't count", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, TROOPER).WithGroundUnitForPlayer(1, MARINE, true, 1).Build());
    const before = g.state.player2.base.damage;
    await F.attackBase(g);
    expect(g.state.player2.base.damage - before).toBe(3);
  });
});
