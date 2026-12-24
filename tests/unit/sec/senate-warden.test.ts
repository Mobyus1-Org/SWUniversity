import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, no, prompt, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const XP = Cards.upgrades.token.experience;

describe("SEC_059 Senate Warden", () => {
  it("may disclose Vigilance to give Experience when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.senateWarden).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP]);
  });
  it("may decline", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.senateWarden).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await no(g, 1);
    expect(prompt(g)).toBeFalsy();
  });
});
