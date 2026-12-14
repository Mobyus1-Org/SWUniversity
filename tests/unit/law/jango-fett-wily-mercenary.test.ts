import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, XP } = F;
const JANGO = Cards.units.law.jangoFettWilyMercenary;

// LAW_087 Jango Fett (Wily Mercenary, 6/5 Ground): Shielded. "On Attack: If this unit is upgraded,
// exhaust an enemy unit."
describe("LAW_087 Jango Fett (Wily Mercenary)", () => {
  it("is Shielded: playing him gives him a Shield token", async () => {
    const g = load(board().WithCardInHandForPlayer(1, JANGO).Build());
    await F.playFromHand(g);
    expect(F.count(g.state.player1.groundArena[0], F.SHIELD)).toBe(1);
  });

  it("On Attack while upgraded: exhausts the chosen enemy unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, JANGO).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(XP, 1)])
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    await F.pick(g, [g.state.player2.groundArena[1].playId]);
    expect(g.state.player2.groundArena[1].ready).toBe(false);
    expect(g.state.player2.groundArena[0].ready).toBe(true); // control
  });

  it("control: with no upgrade there is no prompt", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, JANGO).WithGroundUnitForPlayer(2, MARINE).Build());
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
