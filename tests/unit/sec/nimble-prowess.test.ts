import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("SEC_069 Nimble Prowess", () => {
  const build = () => load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithSpaceUnitForPlayer(2, Cards.units.lof.jediVector).WithCardInHandForPlayer(1, Cards.upgrades.sec.nimbleProwess));
  it("attaches to a friendly unit and may exhaust a unit in its arena", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.spaceArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
  it("may skip the exhaust", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await no(g, 1);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
