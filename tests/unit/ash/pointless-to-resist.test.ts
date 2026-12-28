import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";

const UP = Cards.upgrades.ash.pointlessToResist;
const { board, load, MARINE } = F; // 3/3 Ground

// ASH_054 Pointless to Resist: "Attached unit gets –3/–0 while attacking a base."
describe("ASH_054 Pointless to Resist", () => {
  const withUp = () => load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(UP, 1)]).Build());

  it("deals no damage to a base", async () => {
    const g = withUp();
    await F.attackBase(g);
    expect(g.state.player2.base.damage).toBe(10); // 3 – 3 = 0, floored
  });

  it("control: without the upgrade the same attack deals 3", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).Build());
    await F.attackBase(g);
    expect(g.state.player2.base.damage).toBe(13);
  });

  it("does not reduce damage dealt to a unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(UP, 1)]).WithGroundUnitForPlayer(2, MARINE).Build());
    const target = g.state.player2.groundArena[0];
    await F.attackUnit(g, 0, target.playId);
    expect(g.state.player2.groundArena.length).toBe(0); // 3 damage kills the 3/3 Marine
  });
});
