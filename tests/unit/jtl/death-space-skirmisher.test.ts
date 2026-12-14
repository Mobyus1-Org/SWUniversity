import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XWING } = F;
const SKIRMISHER = Cards.units.jtl.deathSpaceSkirmisher;

// JTL_217 Death Space Skirmisher (3/3 Space, cost 3): "When Played: If you control another space unit,
// you may exhaust a unit."
describe("JTL_217 Death Space Skirmisher", () => {
  it("with another friendly space unit, may exhaust a unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SKIRMISHER).WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("decline leaves everything ready", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SKIRMISHER).WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("without another space unit (the Skirmisher itself doesn't count) nothing is offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SKIRMISHER).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("an ENEMY space unit does not satisfy the condition", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SKIRMISHER).WithSpaceUnitForPlayer(2, XWING).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
