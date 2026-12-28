import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.ahsokaTano;

describe("SEC_096 Ahsoka Tano", () => {
  it("may disclose CommandHeroism to attack with another unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.yes(g, 1);
    await g.revealFromHandAsync(1, [0]);
    await F.pick(g, 1, g.state.player1.groundArena[1].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(5);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player1.groundArena[1].ready).toBe(true);
  });
});
