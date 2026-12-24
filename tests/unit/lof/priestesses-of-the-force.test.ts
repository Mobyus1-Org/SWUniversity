import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, setForce, prompt, upgradeIds, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const SHIELD = Cards.upgrades.token.shield;

describe("LOF_072 Priestesses of the Force", () => {
  it("may use the Force to shield up to 5 units", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.lof.priestessesOfTheForce072));
    setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([SHIELD]);
    expect(upgradeIds(g.state.player2.groundArena[0])).toEqual([SHIELD]);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("offers nothing without the Force", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.lof.priestessesOfTheForce072));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
  it("may keep the Force", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "LOF_072"));
    setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena.flatMap(u => u.upgrades)).toHaveLength(0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
