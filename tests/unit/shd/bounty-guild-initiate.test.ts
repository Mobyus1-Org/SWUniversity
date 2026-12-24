import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, prompt, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SHD_254 Bounty Guild Initiate", () => {
  it("may deal 2 with another Bounty Hunter", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.shd.bountyGuildInitiate).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.shd.bountyGuildInitiate));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });
  it("offers nothing alone", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.shd.bountyGuildInitiate));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SHD_254").WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "SHD_254"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual(g.state.player2.groundArena.map(() => 0));
  });
});
