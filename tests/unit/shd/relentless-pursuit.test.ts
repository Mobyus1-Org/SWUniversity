import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const SHIELD = Cards.upgrades.token.shield;

describe("SHD_232 Relentless Pursuit", () => {
  it("captures a unit costing no more, and shields a Bounty Hunter", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, 'SHD_254').WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, 'SHD_254').WithCardInHandForPlayer(1, Cards.events.shd.relentlessPursuit));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[1].playId]);
    await pick(g, 1, g.state.player2.groundArena[1].playId);
    expect(g.state.player1.groundArena[0].captives).toHaveLength(1);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([SHIELD]);
  });
  it("shields a Bounty Hunter that has nothing to capture", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SHD_254").WithGroundUnitForPlayer(2, Cards.units.sor.consularSecurityForce)
      .WithCardInHandForPlayer(1, Cards.events.shd.relentlessPursuit));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.token.shield]);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });
});
