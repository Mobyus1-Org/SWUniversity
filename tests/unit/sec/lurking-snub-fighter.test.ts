import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_189 Lurking Snub Fighter", () => {
  it("may exhaust a unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.lurkingSnubFighter));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "SEC_189"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.groundArena.every(u => u.ready)).toBe(true);
  });
});
