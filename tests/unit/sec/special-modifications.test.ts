import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, ids, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_227 Special Modifications", () => {
  it("may create a Spy when attached to a Transport", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.theChancellorsShuttle).WithCardInHandForPlayer(1, Cards.upgrades.sec.specialModifications));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    await yes(g, 1);
    expect(ids(g.state.player1.groundArena)).toEqual(["SEC_T01"]);
  });
  it("attaches to a non-Transport Vehicle without the offer", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sor.allianceXWing).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.upgrades.sec.specialModifications));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.spaceArena[0].playId]);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    expect(prompt(g)).toBeFalsy();
  });
  it("may skip the Spy", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, "SEC_027").WithCardInHandForPlayer(1, "SEC_227"));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    await decline(g);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
