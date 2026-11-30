import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const HOPPER = Cards.units.jtl.zygerrianStarhopper;

// JTL_183 Zygerrian Starhopper: cost 2, 2/3 Space. "When Defeated: Deal 2 indirect damage to a player."
// Same shape as Droid Missile Platform: choose the player, who assigns the damage.
const withHopper = (extra: (b: ReturnType<typeof board>) => ReturnType<typeof board> = b => b) =>
  load(extra(board().WithSpaceUnitForPlayer(1, HOPPER).WithCardInHandForPlayer(1, Cards.events.sor.vanquish)).Build());
const defeatMine = async (g: ReturnType<typeof load>) => {
  await g.playCardFromHandAsync(1, 0);
  await g.chooseSpaceUnitAsync(1, 0); // Vanquish my own Starhopper
};

describe("JTL_183 Zygerrian Starhopper", () => {
  it("When Defeated: offers Opponent / Yourself", async () => {
    const g = withHopper();
    await defeatMine(g);
    const r = g.lastDispatchResponse?.resolutionNeeded as { type: string; options?: string[] };
    expect(r.type).toBe("Option");
    expect(r.options).toContain("Opponent");
    expect(r.options).toContain("Yourself");
  });

  it("2 indirect damage to the OPPONENT, assigned by them", async () => {
    const g = withHopper(b => b.WithGroundUnitForPlayer(2, CSF));
    await defeatMine(g);
    await g.chooseOptionAsync(1, "Opponent");
    await g.dispatchAsync(2, "choose-target", {
      spreadDamageAssignments: [
        { playId: "player2.base", damage: 1 },
        { playId: g.state.player2.groundArena[0].playId, damage: 1 },
      ],
    });
    expect(g.state.player2.base.damage).toBe(11);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("you can choose YOURSELF (the exact total is still required: 2)", async () => {
    const g = withHopper(b => b.WithGroundUnitForPlayer(1, MARINE));
    await defeatMine(g);
    await g.chooseOptionAsync(1, "Yourself");
    await g.dispatchAsync(1, "choose-target", { spreadDamageAssignments: [{ playId: "player1.base", damage: 2 }] });
    expect(g.state.player1.base.damage).toBe(12);
  });

  it("a wrong total is refused", async () => {
    const g = withHopper(b => b.WithGroundUnitForPlayer(2, CSF));
    await defeatMine(g);
    await g.chooseOptionAsync(1, "Opponent");
    await g.dispatchAsync(2, "choose-target", { spreadDamageAssignments: [{ playId: "player2.base", damage: 3 }] });
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });

  it("an opponent with no units takes all 2 on the base, with no prompt", async () => {
    const g = withHopper();
    await defeatMine(g);
    await g.chooseOptionAsync(1, "Opponent");
    expect(g.state.player2.base.damage).toBe(12);
    expect(F.prompt(g)).toBeNull();
  });
});
