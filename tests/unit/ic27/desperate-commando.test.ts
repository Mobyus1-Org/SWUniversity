import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const COMMANDO = Cards.units.ic27.desperateCommando;

// IC27_048 Desperate Commando (reprint of JTL_060): "When Defeated: You may give a unit –1/–1 for this phase."
// The Commando (2/2) attacks a Marine (3/3): it dies and leaves the Marine on 2 damage.
const setup = () => board().WithGroundUnitForPlayer(1, COMMANDO).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, MARINE);

describe("IC27_048 Desperate Commando", () => {
  it("When Defeated: gives a unit –1/–1 for this phase", async () => {
    const g = load(setup().Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseGroundUnitAsync(2, 0);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 1); // the untouched Marine
    const target = g.state.player2.groundArena[1];
    expect(F.power(target)).toBe(2);
    expect(F.hp(target)).toBe(2);
  });

  it("the –1/–1 can defeat a unit that is already damaged", async () => {
    const g = load(setup().Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseGroundUnitAsync(2, 0);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 0); // the Marine that traded: 2 damage on a 3 HP body
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("declining leaves stats untouched", async () => {
    const g = load(setup().Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseGroundUnitAsync(2, 0);
    expect(F.prompt(g)?.type).toBe("Option"); // a prompt really is shown, so "No" is not a silent no-op
    await g.chooseNoAsync(1);
    expect(F.power(g.state.player2.groundArena[1])).toBe(3);
    expect(F.hp(g.state.player2.groundArena[1])).toBe(3);
  });

  it("'a unit' — a friendly unit is a legal target", async () => {
    const g = load(setup().WithGroundUnitForPlayer(1, MARINE).Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseGroundUnitAsync(2, 0);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(1, 0);
    expect(F.power(g.state.player1.groundArena[0])).toBe(2);
  });
});
