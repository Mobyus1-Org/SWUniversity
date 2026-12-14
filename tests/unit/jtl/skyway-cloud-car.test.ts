import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, GUNGAN } = F;
const CAR = Cards.units.jtl.skywayCloudCar;

// JTL_220 Skyway Cloud Car (3/3 Ground, cost 3): "When Defeated: You may return a non-leader unit with
// 2 or less power to its owner's hand." The Car (3/3) attacks a 3/7 and dies.
const setup = () => load(board().WithGroundUnitForPlayer(1, CAR).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, GUNGAN).Build());

describe("JTL_220 Skyway Cloud Car", () => {
  it("When Defeated: may return a unit with 2 or less power to its owner's hand", async () => {
    const g = setup();
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[1].playId]); // the 2-power Gungan
    expect(g.state.player2.groundArena.map(u => u.cardId)).toEqual([CSF]);
    expect(g.state.player2.hand.some(c => c.cardId === GUNGAN)).toBe(true);
  });

  it("units with more than 2 power are not offered", async () => {
    const g = setup();
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    await g.chooseYesAsync(1);
    const offered = (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
    expect(offered).toEqual([g.state.player2.groundArena[1].playId]);
  });

  it("decline leaves the board alone", async () => {
    const g = setup();
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena).toHaveLength(2);
  });

  it("nothing is offered when no unit has 2 or less power", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, CAR).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)).toBeNull();
  });
});
