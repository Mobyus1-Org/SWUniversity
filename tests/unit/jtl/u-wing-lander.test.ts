import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XWING, XP, SHIELD, count } = F;
const LANDER = Cards.units.jtl.uWingLander;

// JTL_070 U-Wing Lander (2/2 Space, cost 5): "When Played: Give 3 Experience tokens to this unit.
// When this unit completes an attack (and survives): You may attach an upgrade on this unit to another
// eligible friendly Vehicle unit."
describe("JTL_070 U-Wing Lander", () => {
  it("When Played: gives 3 Experience tokens to itself", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LANDER).Build());
    await F.playFromHand(g);
    expect(count(g.state.player1.spaceArena[0], XP)).toBe(3);
  });

  const attackSetup = () => load(board()
    .WithSpaceUnitForPlayer(1, LANDER).WithUpgradesOnSpaceUnitForPlayer(1, 0, [F.up(XP, 1), F.up(SHIELD, 1)])
    .WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(1, MARINE).Build());

  it("after attacking, may move an upgrade to another friendly Vehicle (accept)", async () => {
    const g = attackSetup();
    await F.attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    const lander = g.state.player1.spaceArena[0];
    const xpPlayId = lander.upgrades.find(u => u.cardId === XP)!.playId;
    await F.pick(g, [xpPlayId]);
    const offered = (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
    expect(offered).toEqual([g.state.player1.spaceArena[1].playId]); // the X-Wing only: a Marine is no Vehicle
    await F.pick(g, offered);
    expect(count(g.state.player1.spaceArena[0], XP)).toBe(0);
    expect(count(g.state.player1.spaceArena[1], XP)).toBe(1);
  });

  it("decline: upgrades stay put", async () => {
    const g = attackSetup();
    await F.attackBase(g, 0, "space");
    await g.chooseNoAsync(1);
    expect(count(g.state.player1.spaceArena[0], XP)).toBe(1);
  });

  it("with no other friendly Vehicle, nothing is offered", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, LANDER).WithUpgradesOnSpaceUnitForPlayer(1, 0, [F.up(XP, 1)])
      .WithGroundUnitForPlayer(1, MARINE).Build());
    await F.attackBase(g, 0, "space");
    expect(F.prompt(g)).toBeNull();
  });
});
