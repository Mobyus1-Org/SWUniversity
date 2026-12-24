import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
import { board, load, pick, yes, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_172 Cinta Kaz", () => {
  it("may attack with a unit when played", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.sec.cintaKaz));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(3);
  });
  it("has Plot", async () => {
    expect(HasPlot(Cards.units.sec.cintaKaz)).toBe(true);
    expect(HasPlot(Cards.upgrades.sec.suddenFerocity)).toBe(true);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "SEC_172"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
    expect(g.state.player2.base.damage).toBe(0);
  });
});
