import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_170 Corellian Hounds", () => {
  it("enters ready if an opponent has no ground units", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.sec.corellianHounds));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
  it("enters exhausted otherwise", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.corellianHounds));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
