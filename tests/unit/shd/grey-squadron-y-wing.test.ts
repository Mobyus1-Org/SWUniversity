import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, no } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SHD_246 Grey Squadron Y-Wing", () => {
  it("lets the opponent choose, then may deal 2", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.shd.greySquadronYWing).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await pick(g, 2, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
    expect(g.state.player2.base.damage).toBe(1);
  });
  it("may hit their base, or skip", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.shd.greySquadronYWing));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await g.dispatchAsync(2, "choose-target", { targetZones: ["Base"], targetPlayers: [2] });
    await no(g, 1);
    expect(g.state.player2.base.damage).toBe(1);
  });
});
