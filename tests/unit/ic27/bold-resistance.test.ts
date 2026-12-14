import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, CSF } = F;
const BOLD = Cards.events.ic27.boldResistance;
const DROID = Cards.units.token.battleDroid; // 1/1, Droid/Trooper/Separatist

const all = (g: ReturnType<typeof load>, p: 1 | 2) => {
  const st = p === 1 ? g.state.player1 : g.state.player2;
  return [...st.groundArena, ...st.spaceArena];
};

// IC27_125 Bold Resistance (reprint of TWI_153): "Choose up to 3 units that share the same Trait.
// Each of those units gets +2/+0 for this phase."
describe("IC27_125 Bold Resistance", () => {
  it("gives +2/+0 to up to 3 units sharing a Trait, HP untouched", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BOLD)
      .WithGroundUnitForPlayer(1, DROID).WithGroundUnitForPlayer(1, DROID).WithGroundUnitForPlayer(1, DROID).Build());
    await F.playFromHand(g);
    await F.pick(g, all(g, 1).map(u => u.playId));
    for (const u of all(g, 1)) {
      expect(F.power(u)).toBe(3);
      expect(F.hp(u)).toBe(1);
    }
  });

  it("rejects a selection whose units do not share a Trait", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BOLD).WithGroundUnitForPlayer(1, DROID).WithGroundUnitForPlayer(1, Cards.units.sor.wampa).Build()); // Droid/Trooper vs Creature
    await F.playFromHand(g);
    await F.pick(g, all(g, 1).map(u => u.playId));
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });

  it("accepts fewer than 3, and can include enemy units", async () => {
    const g = load(board().WithCardInHandForPlayer(1, BOLD).WithGroundUnitForPlayer(2, CSF).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(F.power(g.state.player2.groundArena[0])).toBe(5);
  });
});
