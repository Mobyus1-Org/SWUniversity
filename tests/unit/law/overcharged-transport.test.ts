import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, up, XP, MARINE, XWING } = F;

// LAW_195 Overcharged Transport — 4/3 Space, cost 4. "When Played/When Defeated: You may defeat an upgrade
// attached to a space unit."
const TRANSPORT = Cards.units.law.overchargedTransport;
const RESILIENT = Cards.upgrades.sor.resilient;

describe("LAW_195 Overcharged Transport", () => {
  it("When Played: defeats an upgrade on an enemy space unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player2.spaceArena[0].upgrades.push(up(RESILIENT, 2));
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.spaceArena[0].upgrades[0].playId]);
    expect(g.state.player2.spaceArena[0].upgrades).toHaveLength(0);
  });

  it("a token upgrade is an upgrade too", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player2.spaceArena[0].upgrades.push(up(XP, 2));
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.spaceArena[0].upgrades[0].playId]);
    expect(g.state.player2.spaceArena[0].upgrades).toHaveLength(0);
  });

  it("only upgrades on SPACE units are offered (a ground unit's are not)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(2, XWING).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player2.spaceArena[0].upgrades.push(up(RESILIENT, 2));
    g.state.player2.groundArena[0].upgrades.push(up(RESILIENT, 2));
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.spaceArena[0].upgrades[0].playId]);
  });

  it("declining defeats nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player2.spaceArena[0].upgrades.push(up(RESILIENT, 2));
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.spaceArena[0].upgrades).toHaveLength(1);
  });

  it("control: no upgrade on any space unit → no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("When Defeated: the same offer", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(2, XWING).WithCardInHandForPlayer(1, Cards.events.sor.vanquish).Build());
    g.state.player2.spaceArena[0].upgrades.push(up(RESILIENT, 2));
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.spaceArena[0].playId]);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.spaceArena[0].upgrades[0].playId]);
    expect(g.state.player2.spaceArena[0].upgrades).toHaveLength(0);
  });
});
