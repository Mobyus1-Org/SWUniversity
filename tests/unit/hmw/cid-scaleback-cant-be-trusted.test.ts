import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, upgradeIds } from "../priority-fixtures";

// HMW_197 Cid Scaleback — Can't Be Trusted (Unit, cost 2, 2/2 Ground, unique)
//   "When Played: An opponent chooses a unit they control. Give a Weakness token to it."

const CID = Cards.units.hmw.cidScalebackCantBeTrusted;
const WEAKNESS = Cards.units.token.weakness;
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;

describe("HMW_197 Cid Scaleback — Can't Be Trusted", () => {
  it("the OPPONENT picks one of THEIR units, and it gets the Weakness token", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CID).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    expect([...(prompt(g)?.fromPlayIds ?? [])].sort()).toEqual(g.state.player2.groundArena.map(u => u.playId).sort());
    await pick(g, 2, g.state.player2.groundArena[1].playId);

    expect(upgradeIds(g.state.player2.groundArena[1])).toEqual([WEAKNESS]);
    expect(upgradeIds(g.state.player2.groundArena[0])).toEqual([]);
    expect(g.state.player1.groundArena.every(u => !upgradeIds(u).includes(WEAKNESS))).toBe(true);
  });

  it("with no opposing unit there is nothing to choose and no prompt", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CID).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });

  it("a Weakness token that is lethal defeats the unit (the sweep runs)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, CID).WithGroundUnitForPlayer(2, MARINE, true, 2).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 2, g.state.player2.groundArena[0].playId); // 3/3 with 2 damage: –1/–1 kills it

    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
