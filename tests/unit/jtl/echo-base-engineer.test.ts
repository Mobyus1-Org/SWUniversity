import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, SHIELD, MARINE, XWING } = F;

// JTL_044 Echo Base Engineer — 2/3 Ground, cost 2. "When Played: You may give a Shield token to a
// damaged Vehicle unit."
const ENGINEER = Cards.units.jtl.echoBaseEngineer;

describe("JTL_044 Echo Base Engineer", () => {
  it("gives a Shield token to a damaged friendly Vehicle", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENGINEER).WithSpaceUnitForPlayer(1, XWING).Build());
    g.state.player1.spaceArena[0].damage = 1;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.spaceArena[0].playId]);
    expect(count(g.state.player1.spaceArena[0], SHIELD)).toBe(1);
  });

  it("may Shield an ENEMY damaged Vehicle too ('a damaged Vehicle unit')", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENGINEER).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player2.spaceArena[0].damage = 1;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(count(g.state.player2.spaceArena[0], SHIELD)).toBe(1);
  });

  it("declining gives nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENGINEER).WithSpaceUnitForPlayer(1, XWING).Build());
    g.state.player1.spaceArena[0].damage = 1;
    await playFromHand(g, 0);
    await g.chooseNoAsync(1);
    expect(count(g.state.player1.spaceArena[0], SHIELD)).toBe(0);
  });

  it("control: an UNDAMAGED Vehicle isn't a legal target, so there is no prompt", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENGINEER).WithSpaceUnitForPlayer(1, XWING).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("control: a damaged NON-Vehicle isn't offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENGINEER).WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.player1.groundArena[0].damage = 1;
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });

  it("only the damaged Vehicles are listed when there are several units", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENGINEER)
      .WithSpaceUnitForPlayer(1, XWING).WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(1, MARINE).Build());
    g.state.player1.spaceArena[1].damage = 1;
    await playFromHand(g, 0);
    await g.chooseYesAsync(1);
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player1.spaceArena[1].playId]);
  });
});
