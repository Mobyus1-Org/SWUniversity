import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, SHIELD } = F;
const SKILL = Cards.upgrades.ic27.infiltratorsSkill;

// IC27_133 Infiltrator's Skill (reprint of SOR_166): +1/+1, "Attached unit gains Saboteur."
// Saboteur defeats the defender's Shields before damage, so a shielded 3/3 dies to a 4-power attacker.
const setup = (withSkill: boolean) => {
  const b = board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE);
  if (withSkill) b.WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(SKILL, 1)]);
  return load(b.WithUpgradesOnGroundUnitForPlayer(2, 0, [F.up(SHIELD, 2)]).Build());
};

describe("IC27_133 Infiltrator's Skill", () => {
  it("grants +1/+1", () => {
    const g = setup(true);
    expect(F.power(g.state.player1.groundArena[0])).toBe(4);
    expect(F.hp(g.state.player1.groundArena[0])).toBe(4);
  });

  it("grants Saboteur: the defender's Shield is defeated, so the damage lands", async () => {
    const g = setup(true);
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("control: without the upgrade the Shield absorbs the hit", async () => {
    const g = setup(false);
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(1);
    expect(F.count(g.state.player2.groundArena[0], SHIELD)).toBe(0); // consumed
  });
});
